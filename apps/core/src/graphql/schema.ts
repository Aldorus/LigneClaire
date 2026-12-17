import { requireRole } from '@ligne-claire/auth';
import type { EventCategory, MediaType } from '@ligne-claire/domain';
import { countryGeometryJSON } from '../geo/countries.js';
import type { Context } from './builder.js';
import { EventCategoryEnum, MediaTypeEnum } from './enums.js';
import { builder } from './builder.js';
import './types.js';
import { MediaItemPageRef, MediaItemRef, parsePlaces } from './types.js';

const BBoxInput = builder.inputType('BBoxInput', {
  fields: (t) => ({
    minLng: t.float({ required: true }),
    minLat: t.float({ required: true }),
    maxLng: t.float({ required: true }),
    maxLat: t.float({ required: true }),
  }),
});

const FeedFilterInput = builder.inputType('FeedFilter', {
  fields: (t) => ({
    mediaType: t.field({ type: MediaTypeEnum }),
    category: t.field({ type: EventCategoryEnum }),
    lang: t.string(),
    langs: t.stringList(),
    q: t.string(),
    from: t.field({ type: 'DateTime' }),
    to: t.field({ type: 'DateTime' }),
    minCoverages: t.int(),
    topics: t.stringList(),
    sourceIds: t.idList(),
    location: t.string(),
    country: t.string(),
    bbox: t.field({ type: BBoxInput }),
  }),
});

const PageInput = builder.inputType('PageInput', {
  fields: (t) => ({
    offset: t.int({ defaultValue: 0 }),
    limit: t.int({ defaultValue: 20 }),
  }),
});

// Public API: bound the page so an anonymous caller cannot request huge result sets.
const MAX_PAGE_SIZE = 100;
const MAX_OFFSET = 10_000;

/** Clamped Prisma pagination from a (client-provided) `PageInput`. */
export function pageArgs(
  page: { offset?: number | null; limit?: number | null } | null | undefined,
): { skip: number; take: number } {
  const clamp = (n: number, min: number, max: number) => Math.min(Math.max(n, min), max);
  return {
    skip: clamp(page?.offset ?? 0, 0, MAX_OFFSET),
    take: clamp(page?.limit ?? 20, 1, MAX_PAGE_SIZE),
  };
}

interface FeedFilterValue {
  mediaType?: MediaType | null;
  category?: EventCategory | null;
  lang?: string | null;
  langs?: string[] | null;
  q?: string | null;
  from?: Date | null;
  to?: Date | null;
  minCoverages?: number | null;
  topics?: string[] | null;
  sourceIds?: string[] | null;
  location?: string | null;
  country?: string | null;
  bbox?: { minLng: number; minLat: number; maxLng: number; maxLat: number } | null;
}

function feedWhere(filter?: FeedFilterValue | null) {
  const dateRange =
    filter?.from || filter?.to
      ? {
          firstPublishedAt: {
            ...(filter.from ? { gte: filter.from } : {}),
            ...(filter.to ? { lte: filter.to } : {}),
          },
        }
      : {};
  // Languages: the `langs` list (if not empty) takes precedence over the single `lang`.
  const langFilter =
    filter?.langs && filter.langs.length > 0
      ? { lang: { in: filter.langs } }
      : filter?.lang
        ? { lang: filter.lang }
        : {};
  // "My feed": followed topics (tags) OR followed sources. If either is provided.
  const interests: Array<Record<string, unknown>> = [];
  if (filter?.topics && filter.topics.length > 0) {
    interests.push({ tags: { hasSome: filter.topics } });
  }
  if (filter?.sourceIds && filter.sourceIds.length > 0) {
    interests.push({ eventSources: { some: { sourceId: { in: filter.sourceIds } } } });
  }
  const interestFilter = interests.length > 0 ? { OR: interests } : {};
  return {
    ...(filter?.mediaType ? { dominantMediaType: filter.mediaType } : {}),
    ...(filter?.category ? { category: filter.category } : {}),
    ...langFilter,
    ...(filter?.q ? { title: { contains: filter.q, mode: 'insensitive' as const } } : {}),
    ...dateRange,
    ...interestFilter,
  };
}

/** Combines the filters + (optionally) the coverage threshold through the matching ids. */
async function buildEventWhere(prisma: Context['prisma'], filter?: FeedFilterValue | null) {
  const where = feedWhere(filter);
  // Id constraints coming from subqueries (coverages, place) → intersected.
  const idSets: string[][] = [];

  const min = filter?.minCoverages ?? 0;
  if (min > 1) {
    const groups = await prisma.eventSource.groupBy({
      by: ['eventId'],
      _count: { eventId: true },
      having: { eventId: { _count: { gte: min } } },
    });
    idSets.push(groups.map((g) => g.eventId));
  }

  // Localized feed: events with a place whose name matches (case-insensitive).
  if (filter?.location) {
    const rows = await prisma.$queryRaw<Array<{ id: string }>>`
      SELECT DISTINCT e.id
      FROM event e, jsonb_array_elements(e.places) p
      WHERE p->>'name' ILIKE ${filter.location}
    `;
    idSets.push(rows.map((r) => r.id));
  }

  // Country feed: events with a place falling INSIDE the country polygon (precise,
  // does not catch neighbouring countries the way a rectangle would).
  if (filter?.country) {
    const geojson = countryGeometryJSON(filter.country);
    if (geojson) {
      const rows = await prisma.$queryRaw<Array<{ id: string }>>`
        WITH poly AS (SELECT ST_SetSRID(ST_GeomFromGeoJSON(${geojson}), 4326) AS g)
        SELECT DISTINCT e.id
        FROM event e, jsonb_array_elements(e.places) p, poly
        WHERE ST_Contains(
          poly.g,
          ST_SetSRID(ST_MakePoint((p->>'lng')::float, (p->>'lat')::float), 4326)
        )
      `;
      idSets.push(rows.map((r) => r.id));
    } else {
      idSets.push([]); // unknown country → no result
    }
  }

  // Feed synced with the map: events with a place inside the visible bounds.
  if (filter?.bbox) {
    const { minLng, minLat, maxLng, maxLat } = filter.bbox;
    const rows = await prisma.$queryRaw<Array<{ id: string }>>`
      SELECT DISTINCT e.id
      FROM event e, jsonb_array_elements(e.places) p
      WHERE (p->>'lng')::float BETWEEN ${minLng} AND ${maxLng}
        AND (p->>'lat')::float BETWEEN ${minLat} AND ${maxLat}
    `;
    idSets.push(rows.map((r) => r.id));
  }

  if (idSets.length > 0) {
    const intersection = idSets.reduce((acc, set) => {
      const s = new Set(set);
      return acc.filter((id) => s.has(id));
    });
    return { ...where, id: { in: intersection } };
  }
  return where;
}

// --- User accounts & preferences ---

interface PrefsShape {
  multiSourceOnly: boolean;
  defaultRangeDays: number | null;
  contentLangs: string[];
  followedTopics: string[];
  followedSourceIds: string[];
  followedLocations: string[];
}
interface UserShape {
  id: string;
  email: string;
  name: string | null;
  role: string;
  preferences: PrefsShape;
}

function prefsShape(p: PrefsShape): PrefsShape {
  return {
    multiSourceOnly: p.multiSourceOnly,
    defaultRangeDays: p.defaultRangeDays,
    contentLangs: p.contentLangs,
    followedTopics: p.followedTopics,
    followedSourceIds: p.followedSourceIds,
    followedLocations: p.followedLocations,
  };
}

const UserPreferencesRef = builder.objectRef<PrefsShape>('UserPreferences').implement({
  fields: (t) => ({
    multiSourceOnly: t.exposeBoolean('multiSourceOnly'),
    defaultRangeDays: t.exposeInt('defaultRangeDays', { nullable: true }),
    contentLangs: t.exposeStringList('contentLangs'),
    followedTopics: t.exposeStringList('followedTopics'),
    followedSourceIds: t.exposeIDList('followedSourceIds'),
    followedLocations: t.exposeStringList('followedLocations'),
  }),
});

interface SourceShape {
  id: string;
  name: string;
  domain: string;
  kind: string;
}
const SourceRef = builder.objectRef<SourceShape>('Source').implement({
  fields: (t) => ({
    id: t.exposeID('id'),
    name: t.exposeString('name'),
    domain: t.exposeString('domain'),
    kind: t.exposeString('kind'),
  }),
});

interface LocationCountShape {
  name: string;
  count: number;
}
const LocationCountRef = builder.objectRef<LocationCountShape>('LocationCount').implement({
  fields: (t) => ({
    name: t.exposeString('name'),
    count: t.exposeInt('count'),
  }),
});

const UserRef = builder.objectRef<UserShape>('User').implement({
  fields: (t) => ({
    id: t.exposeID('id'),
    email: t.exposeString('email'),
    name: t.exposeString('name', { nullable: true }),
    role: t.exposeString('role'),
    preferences: t.field({ type: UserPreferencesRef, resolve: (u) => u.preferences }),
  }),
});

const UpdateMyPreferencesInput = builder.inputType('UpdateMyPreferencesInput', {
  fields: (t) => ({
    multiSourceOnly: t.boolean(),
    defaultRangeDays: t.int(),
    contentLangs: t.stringList(),
    followedTopics: t.stringList(),
    followedSourceIds: t.idList(),
    followedLocations: t.stringList(),
  }),
});

/**
 * Ensures a persisted `User` for the authenticated user (upsert by googleSub,
 * refreshes email/name/lastLoginAt) + a preferences row. Throws if anonymous.
 */
async function ensureUser(ctx: Context) {
  const u = requireRole(ctx.user, 'VIEWER'); // simply requires being authenticated
  const dbUser = await ctx.prisma.user.upsert({
    where: { googleSub: u.sub },
    create: {
      googleSub: u.sub,
      email: u.email,
      name: u.name ?? null,
      lastLoginAt: new Date(),
      preferences: { create: {} },
    },
    update: { email: u.email, name: u.name ?? null, lastLoginAt: new Date() },
    include: { preferences: true },
  });
  const prefs =
    dbUser.preferences ??
    (await ctx.prisma.userPreferences.create({ data: { userId: dbUser.id } }));
  return { dbUser, prefs, role: u.role as string };
}

builder.queryType({
  fields: (t) => ({
    feed: t.field({
      type: MediaItemPageRef,
      args: { filter: t.arg({ type: FeedFilterInput }), page: t.arg({ type: PageInput }) },
      resolve: async (_root, args, ctx) => {
        const where = await buildEventWhere(ctx.prisma, args.filter);
        const [nodes, totalCount] = await Promise.all([
          ctx.prisma.event.findMany({
            where,
            orderBy: { firstPublishedAt: 'desc' },
            ...pageArgs(args.page),
          }),
          ctx.prisma.event.count({ where }),
        ]);
        return { nodes, totalCount };
      },
    }),
    mediaItem: t.field({
      type: MediaItemRef,
      nullable: true,
      args: { id: t.arg.id({ required: true }) },
      resolve: (_root, args, ctx) =>
        ctx.prisma.event.findUnique({ where: { id: String(args.id) } }),
    }),
    search: t.field({
      type: MediaItemPageRef,
      args: {
        q: t.arg.string({ required: true }),
        filter: t.arg({ type: FeedFilterInput }),
        page: t.arg({ type: PageInput }),
      },
      resolve: async (_root, args, ctx) => {
        const q = args.q;
        // Optional filters (period, languages, topics/sources, geo…) intersected
        // with the title/summary full-text search.
        const filterWhere = await buildEventWhere(ctx.prisma, args.filter);
        const where = {
          AND: [
            filterWhere,
            {
              OR: [
                { title: { contains: q, mode: 'insensitive' as const } },
                { summary: { contains: q, mode: 'insensitive' as const } },
              ],
            },
          ],
        };
        const [nodes, totalCount] = await Promise.all([
          ctx.prisma.event.findMany({
            where,
            orderBy: { firstPublishedAt: 'desc' },
            ...pageArgs(args.page),
          }),
          ctx.prisma.event.count({ where }),
        ]);
        return { nodes, totalCount };
      },
    }),
    mapItems: t.field({
      type: [MediaItemRef],
      args: { bbox: t.arg({ type: BBoxInput }), filter: t.arg({ type: FeedFilterInput }) },
      // Places live in the `event.places` JSON (not enriched yet); they are
      // filtered in memory on a recent sample. Empty until something is geocoded.
      resolve: async (_root, args, ctx) => {
        const events = await ctx.prisma.event.findMany({
          where: await buildEventWhere(ctx.prisma, args.filter),
          orderBy: { firstPublishedAt: 'desc' },
          // Wide cap: the map aggregates client-side (counts consistent with
          // the feed). Replace with a server-side aggregation if the volume explodes.
          take: 5000,
        });
        const bbox = args.bbox;
        return events.filter((e) => {
          const places = parsePlaces(e.places);
          if (places.length === 0) return false;
          if (!bbox) return true;
          return places.some(
            (p) =>
              p.lng >= bbox.minLng &&
              p.lng <= bbox.maxLng &&
              p.lat >= bbox.minLat &&
              p.lat <= bbox.maxLat,
          );
        });
      },
    }),
    me: t.field({
      type: UserRef,
      nullable: true,
      resolve: async (_root, _args, ctx) => {
        if (!ctx.user) return null;
        const { dbUser, prefs, role } = await ensureUser(ctx);
        return {
          id: dbUser.id,
          email: dbUser.email,
          name: dbUser.name,
          role,
          preferences: prefsShape(prefs),
        };
      },
    }),
    sources: t.field({
      type: [SourceRef],
      resolve: (_root, _args, ctx) => ctx.prisma.source.findMany({ orderBy: { name: 'asc' } }),
    }),
    locations: t.field({
      type: [LocationCountRef],
      args: { limit: t.arg.int() },
      resolve: async (_root, args, ctx) => {
        const limit = Math.min(Math.max(args.limit ?? 100, 1), 500);
        return ctx.prisma.$queryRaw<LocationCountShape[]>`
          SELECT p->>'name' AS name, COUNT(*)::int AS count
          FROM event e, jsonb_array_elements(e.places) p
          WHERE p->>'name' IS NOT NULL
          GROUP BY p->>'name'
          ORDER BY count DESC, name ASC
          LIMIT ${limit}
        `;
      },
    }),
  }),
});

builder.mutationType({
  fields: (t) => ({
    updateMyPreferences: t.field({
      type: UserPreferencesRef,
      args: { input: t.arg({ type: UpdateMyPreferencesInput, required: true }) },
      resolve: async (_root, { input }, ctx) => {
        const { dbUser } = await ensureUser(ctx);
        // Only the provided fields are changed (undefined = unchanged).
        const data = {
          ...(input.multiSourceOnly != null ? { multiSourceOnly: input.multiSourceOnly } : {}),
          ...(input.defaultRangeDays !== undefined
            ? { defaultRangeDays: input.defaultRangeDays }
            : {}),
          ...(input.contentLangs != null ? { contentLangs: input.contentLangs } : {}),
          ...(input.followedTopics != null ? { followedTopics: input.followedTopics } : {}),
          ...(input.followedSourceIds != null
            ? { followedSourceIds: input.followedSourceIds }
            : {}),
          ...(input.followedLocations != null
            ? { followedLocations: input.followedLocations }
            : {}),
        };
        const prefs = await ctx.prisma.userPreferences.upsert({
          where: { userId: dbUser.id },
          create: { userId: dbUser.id, ...data },
          update: data,
        });
        return prefsShape(prefs);
      },
    }),
  }),
});

export const schema = builder.toSchema();
