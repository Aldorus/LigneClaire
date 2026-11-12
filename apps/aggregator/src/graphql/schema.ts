import { GraphQLError } from 'graphql';
import { AuthorizationError, requireRole, type Role } from '@ligne-claire/auth';
import type { Prisma } from '@ligne-claire/db';
import {
  fluxConfigSchemas,
  parseReliabilityConfig,
  RELIABILITY_CONFIG_KEY,
  reliabilityConfigSchema,
  type FluxKind,
} from '@ligne-claire/domain';
import {
  getLlmTrace,
  getLlmUsage,
  isLangfuseConfigured,
  listLlmTraces,
} from '../observability/langfuse.js';
import { loadReliabilityConfig, recomputeSourceScores } from '../pipeline/reliability.js';
import { runFlux } from '../pipeline/run-flux.js';
import { computeNextRunAt } from '../pipeline/scheduling.js';
import type { Context } from './builder.js';
import { builder } from './builder.js';
import {
  FluxKindEnum,
  FluxRunStatusEnum,
  MediaTypeEnum,
  RunTriggerEnum,
  SourceKindEnum,
  AiPolicyEnum,
  CoverageTypeEnum,
} from './enums.js';
import './types.js';
import {
  EventPageRef,
  EventRef,
  FluxRef,
  FluxRunPageRef,
  FluxRunRef,
  LlmTraceDetailRef,
  LlmTracePageRef,
  LlmUsageRef,
  PipelineHealthRef,
  ResetResultRef,
  SourceRef,
  ViewerRef,
} from './types.js';

function validateFluxConfig(kind: FluxKind, config: unknown): unknown {
  const result = fluxConfigSchemas[kind].safeParse(config);
  if (!result.success) {
    throw new GraphQLError(`Invalid config for kind ${kind}: ${result.error.message}`);
  }
  return result.data;
}

/** RBAC guard: requires at least the `min` role, as a clean GraphQL error. */
function assertRole(ctx: Context, min: Role) {
  try {
    return requireRole(ctx.user, min);
  } catch (err) {
    if (err instanceof AuthorizationError) {
      throw new GraphQLError(err.message, { extensions: { code: err.code } });
    }
    throw err;
  }
}

// --- Inputs ---

const UpdateSourceProfileInput = builder.inputType('UpdateSourceProfileInput', {
  fields: (t) => ({
    coverageType: t.field({ type: CoverageTypeEnum }),
    aiPolicy: t.field({ type: AiPolicyEnum }),
    aiPolicyUrl: t.string(),
  }),
});

const LlmTraceFilterInput = builder.inputType('LlmTraceFilter', {
  fields: (t) => ({
    agent: t.string(),
    fluxId: t.id(),
  }),
});

const PageInput = builder.inputType('PageInput', {
  fields: (t) => ({
    offset: t.int({ defaultValue: 0 }),
    limit: t.int({ defaultValue: 25 }),
  }),
});

const FluxRunFilterInput = builder.inputType('FluxRunFilter', {
  fields: (t) => ({
    fluxId: t.id(),
    status: t.field({ type: FluxRunStatusEnum }),
    trigger: t.field({ type: RunTriggerEnum }),
  }),
});

const EventFilterInputType = builder.inputType('EventFilter', {
  fields: (t) => ({
    mediaType: t.field({ type: MediaTypeEnum }),
    lang: t.string(),
    tag: t.string(),
    search: t.string(),
  }),
});

const CreateFluxInput = builder.inputType('CreateFluxInput', {
  fields: (t) => ({
    name: t.string({ required: true }),
    kind: t.field({ type: FluxKindEnum, required: true }),
    config: t.field({ type: 'JSON', required: true }),
    sourceId: t.id(),
    schedule: t.string({ required: true }),
    enabled: t.boolean({ defaultValue: true }),
  }),
});

const UpdateFluxInput = builder.inputType('UpdateFluxInput', {
  fields: (t) => ({
    name: t.string(),
    config: t.field({ type: 'JSON' }),
    sourceId: t.id(),
    schedule: t.string(),
    enabled: t.boolean(),
  }),
});

// --- Query ---

builder.queryType({
  fields: (t) => ({
    me: t.field({
      type: ViewerRef,
      nullable: true,
      resolve: (_root, _args, ctx) => ctx.user,
    }),
    fluxes: t.field({
      type: [FluxRef],
      args: { enabled: t.arg.boolean(), kind: t.arg({ type: FluxKindEnum }) },
      resolve: (_root, args, ctx) => {
        assertRole(ctx, 'OPERATOR');
        return ctx.prisma.flux.findMany({
          where: {
            ...(args.enabled == null ? {} : { enabled: args.enabled }),
            ...(args.kind ? { kind: args.kind } : {}),
          },
          // Stable sort (the tie-break by id avoids reshuffling ties on refetch).
          orderBy: [{ name: 'asc' }, { id: 'asc' }],
        });
      },
    }),
    flux: t.field({
      type: FluxRef,
      nullable: true,
      args: { id: t.arg.id({ required: true }) },
      resolve: (_root, args, ctx) => {
        assertRole(ctx, 'OPERATOR');
        return ctx.prisma.flux.findUnique({ where: { id: String(args.id) } });
      },
    }),
    fluxRuns: t.field({
      type: FluxRunPageRef,
      args: { filter: t.arg({ type: FluxRunFilterInput }), page: t.arg({ type: PageInput }) },
      resolve: async (_root, args, ctx) => {
        assertRole(ctx, 'OPERATOR');
        const where = {
          ...(args.filter?.fluxId ? { fluxId: String(args.filter.fluxId) } : {}),
          ...(args.filter?.status ? { status: args.filter.status } : {}),
          ...(args.filter?.trigger ? { trigger: args.filter.trigger } : {}),
        };
        const [nodes, totalCount] = await Promise.all([
          ctx.prisma.fluxRun.findMany({
            where,
            orderBy: { startedAt: 'desc' },
            skip: args.page?.offset ?? 0,
            take: args.page?.limit ?? 25,
          }),
          ctx.prisma.fluxRun.count({ where }),
        ]);
        return { nodes, totalCount };
      },
    }),
    sources: t.field({
      type: [SourceRef],
      args: { kind: t.arg({ type: SourceKindEnum }), search: t.arg.string() },
      resolve: (_root, args, ctx) => {
        assertRole(ctx, 'OPERATOR');
        return ctx.prisma.source.findMany({
          where: {
            ...(args.kind ? { kind: args.kind } : {}),
            ...(args.search
              ? { name: { contains: args.search, mode: 'insensitive' as const } }
              : {}),
          },
          orderBy: { name: 'asc' },
        });
      },
    }),
    source: t.field({
      type: SourceRef,
      nullable: true,
      args: { id: t.arg.id({ required: true }) },
      resolve: (_root, args, ctx) => {
        assertRole(ctx, 'OPERATOR');
        return ctx.prisma.source.findUnique({ where: { id: String(args.id) } });
      },
    }),
    events: t.field({
      type: EventPageRef,
      args: { filter: t.arg({ type: EventFilterInputType }), page: t.arg({ type: PageInput }) },
      resolve: async (_root, args, ctx) => {
        assertRole(ctx, 'OPERATOR');
        const f = args.filter;
        const where = {
          ...(f?.mediaType ? { dominantMediaType: f.mediaType } : {}),
          ...(f?.lang ? { lang: f.lang } : {}),
          ...(f?.tag ? { tags: { has: f.tag } } : {}),
          ...(f?.search ? { title: { contains: f.search, mode: 'insensitive' as const } } : {}),
        };
        const [nodes, totalCount] = await Promise.all([
          ctx.prisma.event.findMany({
            where,
            orderBy: { firstPublishedAt: 'desc' },
            skip: args.page?.offset ?? 0,
            take: args.page?.limit ?? 25,
          }),
          ctx.prisma.event.count({ where }),
        ]);
        return { nodes, totalCount };
      },
    }),
    event: t.field({
      type: EventRef,
      nullable: true,
      args: { id: t.arg.id({ required: true }) },
      resolve: (_root, args, ctx) => {
        assertRole(ctx, 'OPERATOR');
        return ctx.prisma.event.findUnique({ where: { id: String(args.id) } });
      },
    }),
    pipelineHealth: t.field({
      type: PipelineHealthRef,
      resolve: async (_root, _args, ctx) => {
        assertRole(ctx, 'OPERATOR');
        const since = new Date(Date.now() - 24 * 3600 * 1000);
        const [activeFluxCount, runs, recentErrors] = await Promise.all([
          ctx.prisma.flux.count({ where: { enabled: true } }),
          ctx.prisma.fluxRun.findMany({
            where: { startedAt: { gte: since } },
            select: { status: true, eventsCreated: true, eventsUpdated: true },
          }),
          ctx.prisma.fluxRun.findMany({
            where: { status: 'ERROR', startedAt: { gte: since } },
            orderBy: { startedAt: 'desc' },
            take: 10,
          }),
        ]);
        const runsLast24h = runs.length;
        const errors = runs.filter((r) => r.status === 'ERROR').length;
        return {
          activeFluxCount,
          runsLast24h,
          errorRateLast24h: runsLast24h > 0 ? errors / runsLast24h : 0,
          eventsCreatedLast24h: runs.reduce((acc, r) => acc + r.eventsCreated, 0),
          eventsUpdatedLast24h: runs.reduce((acc, r) => acc + r.eventsUpdated, 0),
          recentErrors,
        };
      },
    }),
    // LLM traces: proxy of the Langfuse API (the keys never leave the server).
    llmTraces: t.field({
      type: LlmTracePageRef,
      args: { filter: t.arg({ type: LlmTraceFilterInput }), page: t.arg({ type: PageInput }) },
      resolve: async (_root, args, ctx) => {
        assertRole(ctx, 'OPERATOR');
        if (!isLangfuseConfigured()) return { configured: false, nodes: [], totalCount: 0 };
        const page = await listLlmTraces({
          agent: args.filter?.agent,
          fluxId: args.filter?.fluxId ? String(args.filter.fluxId) : null,
          offset: args.page?.offset ?? 0,
          limit: args.page?.limit ?? 25,
        });
        return { configured: true, ...page };
      },
    }),
    llmTrace: t.field({
      type: LlmTraceDetailRef,
      nullable: true,
      args: { id: t.arg.id({ required: true }) },
      resolve: (_root, args, ctx) => {
        assertRole(ctx, 'OPERATOR');
        if (!isLangfuseConfigured()) return null;
        return getLlmTrace(String(args.id));
      },
    }),
    llmUsage: t.field({
      type: LlmUsageRef,
      resolve: async (_root, _args, ctx) => {
        assertRole(ctx, 'OPERATOR');
        if (!isLangfuseConfigured()) {
          return { configured: false, tracesLast24h: 0, costLast24h: 0, costIsPartial: false };
        }
        return { configured: true, ...(await getLlmUsage()) };
      },
    }),
    reliabilityConfig: t.field({
      type: 'JSON',
      resolve: (_root, _args, ctx) => {
        assertRole(ctx, 'OPERATOR');
        return loadReliabilityConfig(ctx.prisma);
      },
    }),
  }),
});

// --- Mutation ---

builder.mutationType({
  fields: (t) => ({
    createFlux: t.field({
      type: FluxRef,
      args: { input: t.arg({ type: CreateFluxInput, required: true }) },
      resolve: (_root, args, ctx) => {
        assertRole(ctx, 'OPERATOR');
        const config = validateFluxConfig(args.input.kind, args.input.config);
        return ctx.prisma.flux.create({
          data: {
            name: args.input.name,
            kind: args.input.kind,
            config: config as object,
            sourceId: args.input.sourceId ? String(args.input.sourceId) : null,
            schedule: args.input.schedule,
            enabled: args.input.enabled ?? true,
            // Due immediately at the dispatcher's next tick.
            nextRunAt: new Date(),
          },
        });
      },
    }),
    updateFlux: t.field({
      type: FluxRef,
      args: {
        id: t.arg.id({ required: true }),
        input: t.arg({ type: UpdateFluxInput, required: true }),
      },
      resolve: async (_root, args, ctx) => {
        assertRole(ctx, 'OPERATOR');
        const id = String(args.id);
        const current = await ctx.prisma.flux.findUniqueOrThrow({ where: { id } });
        const config =
          args.input.config == null
            ? undefined
            : validateFluxConfig(current.kind, args.input.config);
        return ctx.prisma.flux.update({
          where: { id },
          data: {
            ...(args.input.name == null ? {} : { name: args.input.name }),
            ...(config === undefined ? {} : { config: config as object }),
            ...(args.input.sourceId === undefined
              ? {}
              : { sourceId: args.input.sourceId ? String(args.input.sourceId) : null }),
            ...(args.input.schedule == null
              ? {}
              : {
                  schedule: args.input.schedule,
                  nextRunAt: computeNextRunAt(args.input.schedule),
                }),
            ...(args.input.enabled == null ? {} : { enabled: args.input.enabled }),
          },
        });
      },
    }),
    setFluxEnabled: t.field({
      type: FluxRef,
      args: { id: t.arg.id({ required: true }), enabled: t.arg.boolean({ required: true }) },
      resolve: (_root, args, ctx) => {
        assertRole(ctx, 'OPERATOR');
        return ctx.prisma.flux.update({
          where: { id: String(args.id) },
          data: {
            enabled: args.enabled,
            // When re-enabled, make the flux due immediately.
            ...(args.enabled ? { nextRunAt: new Date(), status: 'IDLE' } : { status: 'DISABLED' }),
          },
        });
      },
    }),
    runFluxNow: t.field({
      type: FluxRunRef,
      args: { id: t.arg.id({ required: true }) },
      // MVP: inline execution (MANUAL trigger). In production, the durable path
      // emits an Inngest `flux/run.requested` event consumed by the flux-run function.
      resolve: (_root, args, ctx) => {
        assertRole(ctx, 'OPERATOR');
        return runFlux(String(args.id), 'MANUAL');
      },
    }),
    setSourceSystemScore: t.field({
      type: SourceRef,
      args: {
        id: t.arg.id({ required: true }),
        score: t.arg.float({ required: true }),
        reason: t.arg.string(),
      },
      resolve: async (_root, args, ctx) => {
        assertRole(ctx, 'OPERATOR');
        // The reason is shown publicly as a factor (BR-011): it is required.
        if (!args.reason?.trim()) {
          throw new GraphQLError('Reason required: it is shown publicly with the score.');
        }
        if (args.score < 0 || args.score > 1)
          throw new GraphQLError('Score expected between 0 and 1.');
        const id = String(args.id);
        const source = await ctx.prisma.source.findUniqueOrThrow({ where: { id } });
        const factors =
          source.scoreFactors && typeof source.scoreFactors === 'object'
            ? (source.scoreFactors as Record<string, unknown>)
            : {};
        factors.manualOverride = {
          score: args.score,
          reason: args.reason.trim(),
          at: new Date().toISOString(),
        };
        await ctx.prisma.source.update({
          where: { id },
          data: { systemScore: args.score, scoreFactors: factors as Prisma.InputJsonValue },
        });
        // Recomputes the factors so that the "why" reflects the adjustment (BR-011).
        await recomputeSourceScores(ctx.prisma);
        return ctx.prisma.source.findUniqueOrThrow({ where: { id } });
      },
    }),
    clearSourceScoreOverride: t.field({
      type: SourceRef,
      args: { id: t.arg.id({ required: true }) },
      resolve: async (_root, args, ctx) => {
        assertRole(ctx, 'OPERATOR');
        const id = String(args.id);
        const source = await ctx.prisma.source.findUniqueOrThrow({ where: { id } });
        const rest = { ...((source.scoreFactors ?? {}) as Record<string, unknown>) };
        delete rest.manualOverride;
        await ctx.prisma.source.update({
          where: { id },
          data: { scoreFactors: rest as Prisma.InputJsonValue },
        });
        await recomputeSourceScores(ctx.prisma);
        return ctx.prisma.source.findUniqueOrThrow({ where: { id } });
      },
    }),
    updateSourceProfile: t.field({
      type: SourceRef,
      args: {
        id: t.arg.id({ required: true }),
        input: t.arg({ type: UpdateSourceProfileInput, required: true }),
      },
      resolve: async (_root, args, ctx) => {
        assertRole(ctx, 'OPERATOR');
        const id = String(args.id);
        const { coverageType, aiPolicy, aiPolicyUrl } = args.input;
        if (aiPolicyUrl && !/^https?:\/\//i.test(aiPolicyUrl)) {
          throw new GraphQLError('Invalid AI policy link (http(s) expected).');
        }
        await ctx.prisma.source.update({
          where: { id },
          data: {
            ...(coverageType ? { coverageType } : {}),
            ...(aiPolicy ? { aiPolicy } : {}),
            ...(aiPolicyUrl != null ? { aiPolicyUrl: aiPolicyUrl.trim() || null } : {}),
          },
        });
        // The nature (news / feature) changes whether corroboration applies.
        if (coverageType) await recomputeSourceScores(ctx.prisma);
        return ctx.prisma.source.findUniqueOrThrow({ where: { id } });
      },
    }),
    updateReliabilityConfig: t.field({
      type: 'JSON',
      args: { config: t.arg({ type: 'JSON', required: true }) },
      resolve: async (_root, args, ctx) => {
        const user = assertRole(ctx, 'ADMIN');
        // Strict validation: an invalid config is rejected (no silent fallback).
        const parsed = reliabilityConfigSchema.safeParse(args.config);
        if (!parsed.success) {
          throw new GraphQLError(`Invalid configuration: ${parsed.error.message}`);
        }
        await ctx.prisma.appSetting.upsert({
          where: { key: RELIABILITY_CONFIG_KEY },
          create: {
            key: RELIABILITY_CONFIG_KEY,
            value: parsed.data as Prisma.InputJsonValue,
            updatedBy: user.email,
          },
          update: { value: parsed.data as Prisma.InputJsonValue, updatedBy: user.email },
        });
        await recomputeSourceScores(ctx.prisma);
        return parseReliabilityConfig(parsed.data);
      },
    }),
    resetFluxIngestion: t.field({
      type: ResetResultRef,
      args: { id: t.arg.id({ required: true }) },
      // Destructive action → ADMIN only (BR-002: split/merge & admin fixes).
      resolve: async (_root, args, ctx) => {
        assertRole(ctx, 'ADMIN');
        const id = String(args.id);
        await ctx.prisma.flux.findUniqueOrThrow({ where: { id } });

        // Events touched by THIS flux (before deletion) — only these are considered
        // for orphaning, so as never to touch another flux's content.
        const touched = await ctx.prisma.eventSource.findMany({
          where: { fluxId: id },
          select: { eventId: true },
          distinct: ['eventId'],
        });
        const touchedIds = touched.map((t) => t.eventId);

        // 1. coverages produced by this flux, 2. the flux's runs, in a transaction.
        const [deletedCoverages, deletedRuns] = await ctx.prisma.$transaction([
          ctx.prisma.eventSource.deleteMany({ where: { fluxId: id } }),
          ctx.prisma.fluxRun.deleteMany({ where: { fluxId: id } }),
        ]);

        // 3. among the touched events, delete those that no longer have ANY coverage
        // (events also covered by another flux are kept).
        const deletedEvents = await ctx.prisma.event.deleteMany({
          where: { id: { in: touchedIds }, eventSources: { none: {} } },
        });

        // 4. reset the flux state (rescheduled immediately).
        const flux = await ctx.prisma.flux.update({
          where: { id },
          data: {
            status: 'IDLE',
            lastRunAt: null,
            lastSuccessAt: null,
            lastError: null,
            nextRunAt: new Date(),
          },
        });

        return {
          flux,
          deletedEvents: deletedEvents.count,
          deletedCoverages: deletedCoverages.count,
          deletedRuns: deletedRuns.count,
        };
      },
    }),
  }),
});

export const schema = builder.toSchema();
