import type { Event as DbEvent } from '@ligne-claire/db';
import type { ReliabilityFactor } from '@ligne-claire/domain';
import { builder } from './builder.js';
import { EventSourceRoleEnum, MediaTypeEnum } from './enums.js';
import {
  articleDisclosesAi,
  articleReliability,
  getReliabilityConfig,
  loadCoverages,
  sourceReliability,
  type CoverageShape,
  type ReliabilityShape,
} from './reliability.js';

export interface PlaceShape {
  name: string;
  lat: number;
  lng: number;
  granularity: string | null;
}

/** Parses the `event.places` JSON into usable places (lenient). */
export function parsePlaces(raw: unknown): PlaceShape[] {
  if (!Array.isArray(raw)) return [];
  const out: PlaceShape[] = [];
  for (const item of raw) {
    if (item && typeof item === 'object') {
      const o = item as Record<string, unknown>;
      if (typeof o.name === 'string' && typeof o.lat === 'number' && typeof o.lng === 'number') {
        out.push({
          name: o.name,
          lat: o.lat,
          lng: o.lng,
          granularity: typeof o.granularity === 'string' ? o.granularity : null,
        });
      }
    }
  }
  return out;
}

interface AiIndicatorsShape {
  sourcePolicy: string;
  sourcePolicyUrl: string | null;
  articleDisclosed: boolean;
}

export const PlaceRef = builder.objectRef<PlaceShape>('Place');
export const CoverageRef = builder.objectRef<CoverageShape>('Coverage');
export const ReliabilityRef = builder.objectRef<ReliabilityShape>('Reliability');
export const ReliabilityFactorRef = builder.objectRef<ReliabilityFactor>('ReliabilityFactor');
export const AiIndicatorsRef = builder.objectRef<AiIndicatorsShape>('AiIndicators');
export const MediaItemRef = builder.objectRef<DbEvent>('MediaItem');
export const MediaItemPageRef = builder.objectRef<{ nodes: DbEvent[]; totalCount: number }>(
  'MediaItemPage',
);

PlaceRef.implement({
  fields: (t) => ({
    name: t.exposeString('name'),
    lat: t.exposeFloat('lat'),
    lng: t.exposeFloat('lng'),
    granularity: t.exposeString('granularity', { nullable: true }),
  }),
});

CoverageRef.implement({
  fields: (t) => ({
    id: t.exposeID('id'),
    sourceName: t.string({ resolve: (c) => c.source.name }),
    sourceKind: t.string({ resolve: (c) => c.source.kind }),
    role: t.field({ type: EventSourceRoleEnum, resolve: (c) => c.role }),
    mediaType: t.field({ type: MediaTypeEnum, resolve: (c) => c.mediaType }),
    url: t.exposeString('url'),
    title: t.exposeString('title'),
    publishedAt: t.field({ type: 'DateTime', resolve: (c) => c.publishedAt }),
    reliability: t.field({
      type: ReliabilityRef,
      resolve: async (c, _args, ctx) =>
        articleReliability(c, await getReliabilityConfig(ctx.prisma)),
    }),
    sourceReliability: t.field({
      type: ReliabilityRef,
      resolve: (c) => sourceReliability(c.source),
    }),
    ai: t.field({
      type: AiIndicatorsRef,
      resolve: (c) => ({
        sourcePolicy: c.source.aiPolicy,
        sourcePolicyUrl: c.source.aiPolicyUrl,
        articleDisclosed: articleDisclosesAi(c),
      }),
    }),
  }),
});

ReliabilityFactorRef.implement({
  fields: (t) => ({
    key: t.exposeString('key'),
    applicable: t.exposeBoolean('applicable'),
    value: t.exposeFloat('value', { nullable: true }),
    weight: t.exposeFloat('weight'),
    reason: t.exposeString('reason', { nullable: true }),
    detail: t.field({ type: 'JSON', nullable: true, resolve: (f) => f.detail }),
  }),
});

AiIndicatorsRef.implement({
  fields: (t) => ({
    sourcePolicy: t.exposeString('sourcePolicy'),
    sourcePolicyUrl: t.exposeString('sourcePolicyUrl', { nullable: true }),
    articleDisclosed: t.exposeBoolean('articleDisclosed'),
  }),
});

ReliabilityRef.implement({
  fields: (t) => ({
    displayScore: t.exposeFloat('displayScore', { nullable: true }),
    systemScore: t.exposeFloat('systemScore', { nullable: true }),
    primarySourceName: t.exposeString('primarySourceName', { nullable: true }),
    confidence: t.exposeString('confidence', { nullable: true }),
    factors: t.field({ type: [ReliabilityFactorRef], resolve: (r) => r.factors }),
    evaluatedOn: t.exposeString('evaluatedOn', { nullable: true }),
  }),
});

MediaItemRef.implement({
  fields: (t) => ({
    id: t.exposeID('id'),
    type: t.field({ type: MediaTypeEnum, resolve: (e) => e.dominantMediaType }),
    title: t.exposeString('title'),
    summary: t.exposeString('summary', { nullable: true }),
    publishedAt: t.field({ type: 'DateTime', resolve: (e) => e.firstPublishedAt }),
    lang: t.exposeString('lang'),
    tags: t.exposeStringList('tags'),
    keyFacts: t.field({
      type: ['String'],
      resolve: (e) =>
        Array.isArray(e.keyFacts)
          ? e.keyFacts.filter((f): f is string => typeof f === 'string')
          : [],
    }),
    places: t.field({ type: [PlaceRef], resolve: (e) => parsePlaces(e.places) }),
    coverageCount: t.field({
      type: 'Int',
      resolve: (e, _args, ctx) => ctx.prisma.eventSource.count({ where: { eventId: e.id } }),
    }),
    coverages: t.field({
      type: [CoverageRef],
      resolve: (e, _args, ctx) => loadCoverages(ctx.prisma, e.id),
    }),
    reliability: t.field({
      type: ReliabilityRef,
      // Score of the original article (PRIMARY, otherwise the oldest) — BR-009/012.
      resolve: async (e, _args, ctx) => {
        const coverages = await loadCoverages(ctx.prisma, e.id);
        const primary = coverages.find((c) => c.role === 'PRIMARY') ?? coverages[0];
        if (!primary) {
          return {
            displayScore: null,
            systemScore: null,
            primarySourceName: null,
            confidence: null,
            factors: [],
            evaluatedOn: null,
          };
        }
        return articleReliability(primary, await getReliabilityConfig(ctx.prisma));
      },
    }),
  }),
});

MediaItemPageRef.implement({
  fields: (t) => ({
    nodes: t.field({ type: [MediaItemRef], resolve: (p) => p.nodes }),
    totalCount: t.exposeInt('totalCount'),
  }),
});
