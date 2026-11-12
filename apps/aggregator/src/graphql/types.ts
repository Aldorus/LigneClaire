import type { AuthUser } from '@ligne-claire/auth';
import type {
  Event as DbEvent,
  EventSource,
  Flux,
  FluxRun,
  PrismaClient,
  Source,
} from '@ligne-claire/db';
import { builder } from './builder.js';
import {
  EventSourceRoleEnum,
  FluxKindEnum,
  FluxRunStatusEnum,
  FluxStatusEnum,
  MediaTypeEnum,
  RoleEnum,
  RunTriggerEnum,
  SourceKindEnum,
  AiPolicyEnum,
  CoverageTypeEnum,
} from './enums.js';
import type {
  LlmObservationShape,
  LlmTraceDetailShape,
  LlmTraceShape,
} from '../observability/langfuse.js';

// References declared first (mutually recursive types), implemented afterwards.
export const SourceRef = builder.objectRef<Source>('Source');
export const FluxRef = builder.objectRef<Flux>('Flux');
export const FluxRunRef = builder.objectRef<FluxRun>('FluxRun');
export const EventRef = builder.objectRef<DbEvent>('Event');
export const EventSourceRef = builder.objectRef<EventSource>('EventSource');

interface FluxStatsShape {
  totalRuns: number;
  eventsProduced: number;
  lastFetchedCount: number | null;
}
export const FluxStatsRef = builder.objectRef<FluxStatsShape>('FluxStats');

/**
 * Stats of ALL fluxes in 2 queries (grouped aggregate + last fetch per flux),
 * memoized per GraphQL request. Avoids the N+1 (3 queries × N fluxes) that saturated
 * the Prisma connection pool when the admin lists all fluxes with `stats`.
 * The promise is cached on the context object → a single execution even
 * when the `stats` resolvers resolve in parallel.
 */
const fluxStatsByCtx = new WeakMap<object, Promise<Map<string, FluxStatsShape>>>();

function loadAllFluxStats(ctx: { prisma: PrismaClient }): Promise<Map<string, FluxStatsShape>> {
  let cached = fluxStatsByCtx.get(ctx);
  if (!cached) {
    cached = (async () => {
      const [grouped, latest] = await Promise.all([
        ctx.prisma.fluxRun.groupBy({
          by: ['fluxId'],
          _count: { _all: true },
          _sum: { eventsCreated: true },
        }),
        // Last `fetched_count` per flux (index (flux_id, started_at) already present).
        ctx.prisma.$queryRaw<Array<{ flux_id: string; fetched_count: number }>>`
          SELECT DISTINCT ON (flux_id) flux_id, fetched_count
          FROM flux_run
          ORDER BY flux_id, started_at DESC
        `,
      ]);
      const map = new Map<string, FluxStatsShape>();
      for (const g of grouped) {
        map.set(g.fluxId, {
          totalRuns: g._count._all,
          eventsProduced: g._sum.eventsCreated ?? 0,
          lastFetchedCount: null,
        });
      }
      for (const row of latest) {
        const existing = map.get(row.flux_id);
        if (existing) existing.lastFetchedCount = row.fetched_count;
        else
          map.set(row.flux_id, {
            totalRuns: 0,
            eventsProduced: 0,
            lastFetchedCount: row.fetched_count,
          });
      }
      return map;
    })();
    fluxStatsByCtx.set(ctx, cached);
  }
  return cached;
}

interface PipelineHealthShape {
  activeFluxCount: number;
  runsLast24h: number;
  errorRateLast24h: number;
  eventsCreatedLast24h: number;
  eventsUpdatedLast24h: number;
  recentErrors: FluxRun[];
}
export const PipelineHealthRef = builder.objectRef<PipelineHealthShape>('PipelineHealth');

export const FluxRunPageRef = builder.objectRef<{ nodes: FluxRun[]; totalCount: number }>(
  'FluxRunPage',
);
export const EventPageRef = builder.objectRef<{ nodes: DbEvent[]; totalCount: number }>(
  'EventPage',
);

interface ResetResultShape {
  flux: Flux;
  deletedEvents: number;
  deletedCoverages: number;
  deletedRuns: number;
}
export const ResetResultRef = builder.objectRef<ResetResultShape>('ResetResult');

export const ViewerRef = builder.objectRef<AuthUser>('Viewer');
ViewerRef.implement({
  fields: (t) => ({
    email: t.exposeString('email'),
    name: t.exposeString('name', { nullable: true }),
    role: t.field({ type: RoleEnum, resolve: (u) => u.role }),
  }),
});

SourceRef.implement({
  fields: (t) => ({
    id: t.exposeID('id'),
    name: t.exposeString('name'),
    domain: t.exposeString('domain'),
    kind: t.field({ type: SourceKindEnum, resolve: (s) => s.kind }),
    defaultLang: t.exposeString('defaultLang', { nullable: true }),
    country: t.exposeString('country', { nullable: true }),
    systemScore: t.exposeFloat('systemScore', { nullable: true }),
    scoreFactors: t.field({ type: 'JSON', nullable: true, resolve: (s) => s.scoreFactors ?? null }),
    coverageType: t.field({ type: CoverageTypeEnum, resolve: (s) => s.coverageType }),
    aiPolicy: t.field({ type: AiPolicyEnum, resolve: (s) => s.aiPolicy }),
    aiPolicyUrl: t.exposeString('aiPolicyUrl', { nullable: true }),
    eventCount: t.field({
      type: 'Int',
      resolve: async (s, _args, ctx) => {
        const rows = await ctx.prisma.eventSource.findMany({
          where: { sourceId: s.id },
          select: { eventId: true },
          distinct: ['eventId'],
        });
        return rows.length;
      },
    }),
    createdAt: t.field({ type: 'DateTime', resolve: (s) => s.createdAt }),
    updatedAt: t.field({ type: 'DateTime', resolve: (s) => s.updatedAt }),
  }),
});

FluxRef.implement({
  fields: (t) => ({
    id: t.exposeID('id'),
    name: t.exposeString('name'),
    kind: t.field({ type: FluxKindEnum, resolve: (f) => f.kind }),
    config: t.field({ type: 'JSON', resolve: (f) => f.config }),
    source: t.field({
      type: SourceRef,
      nullable: true,
      resolve: (f, _args, ctx) =>
        f.sourceId ? ctx.prisma.source.findUnique({ where: { id: f.sourceId } }) : null,
    }),
    schedule: t.exposeString('schedule'),
    enabled: t.exposeBoolean('enabled'),
    status: t.field({ type: FluxStatusEnum, resolve: (f) => f.status }),
    lastRunAt: t.field({ type: 'DateTime', nullable: true, resolve: (f) => f.lastRunAt }),
    lastSuccessAt: t.field({ type: 'DateTime', nullable: true, resolve: (f) => f.lastSuccessAt }),
    nextRunAt: t.field({ type: 'DateTime', nullable: true, resolve: (f) => f.nextRunAt }),
    lastError: t.exposeString('lastError', { nullable: true }),
    stats: t.field({
      type: FluxStatsRef,
      // Batched per request (see loadAllFluxStats): 2 queries for all fluxes
      // instead of 3 per flux — otherwise the Prisma connection pool saturates.
      resolve: async (f, _args, ctx) => {
        const map = await loadAllFluxStats(ctx);
        return map.get(f.id) ?? { totalRuns: 0, eventsProduced: 0, lastFetchedCount: null };
      },
    }),
    recentRuns: t.field({
      type: [FluxRunRef],
      args: { limit: t.arg.int({ defaultValue: 10 }) },
      resolve: (f, args, ctx) =>
        ctx.prisma.fluxRun.findMany({
          where: { fluxId: f.id },
          orderBy: { startedAt: 'desc' },
          take: args.limit ?? 10,
        }),
    }),
    createdAt: t.field({ type: 'DateTime', resolve: (f) => f.createdAt }),
    updatedAt: t.field({ type: 'DateTime', resolve: (f) => f.updatedAt }),
  }),
});

FluxStatsRef.implement({
  fields: (t) => ({
    totalRuns: t.exposeInt('totalRuns'),
    eventsProduced: t.exposeInt('eventsProduced'),
    lastFetchedCount: t.exposeInt('lastFetchedCount', { nullable: true }),
  }),
});

FluxRunRef.implement({
  fields: (t) => ({
    id: t.exposeID('id'),
    flux: t.field({
      type: FluxRef,
      resolve: (r, _args, ctx) => ctx.prisma.flux.findUniqueOrThrow({ where: { id: r.fluxId } }),
    }),
    startedAt: t.field({ type: 'DateTime', resolve: (r) => r.startedAt }),
    finishedAt: t.field({ type: 'DateTime', nullable: true, resolve: (r) => r.finishedAt }),
    status: t.field({ type: FluxRunStatusEnum, resolve: (r) => r.status }),
    fetchedCount: t.exposeInt('fetchedCount'),
    eventsCreated: t.exposeInt('eventsCreated'),
    eventsUpdated: t.exposeInt('eventsUpdated'),
    skippedCount: t.exposeInt('skippedCount'),
    error: t.exposeString('error', { nullable: true }),
    trigger: t.field({ type: RunTriggerEnum, resolve: (r) => r.trigger }),
  }),
});

EventRef.implement({
  fields: (t) => ({
    id: t.exposeID('id'),
    title: t.exposeString('title'),
    summary: t.exposeString('summary', { nullable: true }),
    dominantMediaType: t.field({ type: MediaTypeEnum, resolve: (e) => e.dominantMediaType }),
    firstPublishedAt: t.field({ type: 'DateTime', resolve: (e) => e.firstPublishedAt }),
    lang: t.exposeString('lang'),
    places: t.field({ type: 'JSON', resolve: (e) => e.places }),
    entities: t.field({ type: 'JSON', resolve: (e) => e.entities }),
    tags: t.exposeStringList('tags'),
    coverageCount: t.field({
      type: 'Int',
      resolve: (e, _args, ctx) => ctx.prisma.eventSource.count({ where: { eventId: e.id } }),
    }),
    coverages: t.field({
      type: [EventSourceRef],
      resolve: (e, _args, ctx) =>
        ctx.prisma.eventSource.findMany({
          where: { eventId: e.id },
          orderBy: { publishedAt: 'asc' },
        }),
    }),
    createdAt: t.field({ type: 'DateTime', resolve: (e) => e.createdAt }),
    updatedAt: t.field({ type: 'DateTime', resolve: (e) => e.updatedAt }),
  }),
});

EventSourceRef.implement({
  fields: (t) => ({
    id: t.exposeID('id'),
    source: t.field({
      type: SourceRef,
      resolve: (c, _args, ctx) =>
        ctx.prisma.source.findUniqueOrThrow({ where: { id: c.sourceId } }),
    }),
    flux: t.field({
      type: FluxRef,
      resolve: (c, _args, ctx) => ctx.prisma.flux.findUniqueOrThrow({ where: { id: c.fluxId } }),
    }),
    mediaType: t.field({ type: MediaTypeEnum, resolve: (c) => c.mediaType }),
    url: t.exposeString('url'),
    title: t.exposeString('title'),
    summary: t.exposeString('summary', { nullable: true }),
    publishedAt: t.field({ type: 'DateTime', resolve: (c) => c.publishedAt }),
    role: t.field({ type: EventSourceRoleEnum, resolve: (c) => c.role }),
  }),
});

PipelineHealthRef.implement({
  fields: (t) => ({
    activeFluxCount: t.exposeInt('activeFluxCount'),
    runsLast24h: t.exposeInt('runsLast24h'),
    errorRateLast24h: t.exposeFloat('errorRateLast24h'),
    eventsCreatedLast24h: t.exposeInt('eventsCreatedLast24h'),
    eventsUpdatedLast24h: t.exposeInt('eventsUpdatedLast24h'),
    recentErrors: t.field({ type: [FluxRunRef], resolve: (h) => h.recentErrors }),
  }),
});

FluxRunPageRef.implement({
  fields: (t) => ({
    nodes: t.field({ type: [FluxRunRef], resolve: (p) => p.nodes }),
    totalCount: t.exposeInt('totalCount'),
  }),
});

EventPageRef.implement({
  fields: (t) => ({
    nodes: t.field({ type: [EventRef], resolve: (p) => p.nodes }),
    totalCount: t.exposeInt('totalCount'),
  }),
});

ResetResultRef.implement({
  fields: (t) => ({
    flux: t.field({ type: FluxRef, resolve: (r) => r.flux }),
    deletedEvents: t.exposeInt('deletedEvents'),
    deletedCoverages: t.exposeInt('deletedCoverages'),
    deletedRuns: t.exposeInt('deletedRuns'),
  }),
});

// --- LLM traces (Langfuse) ---

export const LlmTraceRef = builder.objectRef<LlmTraceShape>('LlmTrace');
export const LlmObservationRef = builder.objectRef<LlmObservationShape>('LlmObservation');
export const LlmTraceDetailRef = builder.objectRef<LlmTraceDetailShape>('LlmTraceDetail');
export const LlmTracePageRef = builder.objectRef<{
  configured: boolean;
  nodes: LlmTraceShape[];
  totalCount: number;
}>('LlmTracePage');
export const LlmUsageRef = builder.objectRef<{
  configured: boolean;
  tracesLast24h: number;
  costLast24h: number;
  costIsPartial: boolean;
}>('LlmUsage');

LlmTraceRef.implement({
  fields: (t) => ({
    id: t.exposeID('id'),
    agent: t.exposeString('agent', { nullable: true }),
    name: t.exposeString('name', { nullable: true }),
    timestamp: t.field({ type: 'DateTime', resolve: (tr) => tr.timestamp }),
    latency: t.exposeFloat('latency', { nullable: true }),
    totalCost: t.exposeFloat('totalCost', { nullable: true }),
    fluxId: t.exposeID('fluxId', { nullable: true }),
    url: t.exposeString('url', { nullable: true }),
  }),
});

LlmObservationRef.implement({
  fields: (t) => ({
    id: t.exposeID('id'),
    type: t.exposeString('type'),
    name: t.exposeString('name', { nullable: true }),
    model: t.exposeString('model', { nullable: true }),
    startTime: t.field({ type: 'DateTime', resolve: (o) => o.startTime }),
    latency: t.exposeFloat('latency', { nullable: true }),
    level: t.exposeString('level'),
    statusMessage: t.exposeString('statusMessage', { nullable: true }),
    inputTokens: t.exposeInt('inputTokens', { nullable: true }),
    outputTokens: t.exposeInt('outputTokens', { nullable: true }),
    totalCost: t.exposeFloat('totalCost', { nullable: true }),
    input: t.field({ type: 'JSON', nullable: true, resolve: (o) => o.input ?? null }),
    output: t.field({ type: 'JSON', nullable: true, resolve: (o) => o.output ?? null }),
  }),
});

LlmTraceDetailRef.implement({
  fields: (t) => ({
    trace: t.field({ type: LlmTraceRef, resolve: (d) => d.trace }),
    input: t.field({ type: 'JSON', nullable: true, resolve: (d) => d.input ?? null }),
    output: t.field({ type: 'JSON', nullable: true, resolve: (d) => d.output ?? null }),
    observations: t.field({ type: [LlmObservationRef], resolve: (d) => d.observations }),
  }),
});

LlmTracePageRef.implement({
  fields: (t) => ({
    configured: t.exposeBoolean('configured'),
    nodes: t.field({ type: [LlmTraceRef], resolve: (p) => p.nodes }),
    totalCount: t.exposeInt('totalCount'),
  }),
});

LlmUsageRef.implement({
  fields: (t) => ({
    configured: t.exposeBoolean('configured'),
    tracesLast24h: t.exposeInt('tracesLast24h'),
    costLast24h: t.exposeFloat('costLast24h'),
    costIsPartial: t.exposeBoolean('costIsPartial'),
  }),
});
