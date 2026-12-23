import { extractClaims, withTraceContext, type ExtractedClaim } from '@ligne-claire/agents';
import {
  getPrisma,
  type Event,
  type EventCategory,
  type Flux,
  type FluxRun,
  type Prisma,
  type Source,
  type PrismaClient,
} from '@ligne-claire/db';
import type { ArticleSignals, RunTrigger, SourceKind } from '@ligne-claire/domain';
import { captureError, captureEvent } from '@ligne-claire/telemetry';
import { getConnector } from '../connectors/index.js';
import { FeedHttpError } from '../connectors/http.js';
import { isHttpUrl, type NormalizedEntry } from '../connectors/types.js';
import { computeDedupKey } from './dedup.js';
import { findMatchingEvent, isEventMatchingEnabled, MATCH_WINDOW_HOURS } from './matching.js';
import { computeNextRunAt, rateLimitedNextRunAt } from './scheduling.js';
import { recomputeSourceScores } from './reliability.js';
import { isSynthesisEnabled, synthesizeEventById } from './synthesis.js';

type IngestOutcome = 'created' | 'updated' | 'noop';

interface IngestResult {
  outcome: IngestOutcome;
  event: Event;
}

// Press agencies (wire) — recognized for assigning the PRIMARY role (BR-001).
const WIRE_PATTERNS = [
  /\bafp\b/i,
  /agence france/i,
  /reuters/i,
  /\bap\b/i,
  /associated press/i,
  /presse canadienne/i,
  /canadian press/i,
];

function guessSourceKind(name: string): SourceKind {
  return WIRE_PATTERNS.some((re) => re.test(name)) ? 'WIRE' : 'PUBLISHER';
}

function toJson(value: unknown): Prisma.InputJsonValue {
  // JSON.parse(stringify) drops the `undefined` values (forbidden in Prisma JSON).
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

/** Decomposition enabled when an LLM key is present and not disabled (`CLAIM_EXTRACTION=false`). */
function isClaimExtractionEnabled(): boolean {
  if (process.env.CLAIM_EXTRACTION === 'false') return false;
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

/** Fallback claim = the item as is (extraction disabled or failed). */
function fallbackClaim(entry: NormalizedEntry): ExtractedClaim {
  return { title: entry.title, summary: entry.summary ?? '', entities: [], places: [] };
}

/** Resolves a coverage's source: the flux's own, otherwise upsert by domain. */
async function resolveSource(
  prisma: PrismaClient,
  flux: Flux,
  entry: NormalizedEntry,
): Promise<Source> {
  if (flux.sourceId) {
    const owned = await prisma.source.findUnique({ where: { id: flux.sourceId } });
    if (owned) return owned;
  }
  return prisma.source.upsert({
    where: { domain: entry.sourceDomain },
    create: {
      name: entry.sourceName,
      domain: entry.sourceDomain,
      kind: guessSourceKind(entry.sourceName),
    },
    update: {},
  });
}

/**
 * Assigns the roles of an event's coverages according to BR-001:
 * a WIRE source always wins (the oldest if several); otherwise the
 * oldest coverage. The others become REPOST.
 */
async function recomputeRoles(prisma: PrismaClient, eventId: string): Promise<void> {
  const coverages = await prisma.eventSource.findMany({
    where: { eventId },
    include: { source: true },
    orderBy: { publishedAt: 'asc' },
  });
  if (coverages.length === 0) return;

  const wires = coverages.filter((c) => c.source.kind === 'WIRE');
  const primary = (wires.length > 0 ? wires : coverages)[0]!;

  await prisma.$transaction(
    coverages.map((coverage) =>
      prisma.eventSource.update({
        where: { id: coverage.id },
        data: { role: coverage.id === primary.id ? 'PRIMARY' : 'REPOST' },
      }),
    ),
  );
}

/**
 * Ingests ONE claim (an event extracted from an item): exact title-key match →
 * otherwise LLM judge (BR-002) → otherwise creation. Attaches the coverage (item) and
 * (re)computes the roles. The coverage title/summary = the claim's;
 * the claim's places/entities initialize the event on creation (BR-005).
 */
async function ingestClaim(
  prisma: PrismaClient,
  flux: Flux,
  source: Source,
  entry: NormalizedEntry,
  claim: ExtractedClaim,
  signals: ArticleSignals | null,
): Promise<IngestResult> {
  const dedupKey = computeDedupKey(claim.title);
  const windowMs = MATCH_WINDOW_HOURS * 3600 * 1000;

  // 1. Fast exact match: same title key within the window (no LLM).
  let event = await prisma.event.findFirst({
    where: {
      dedupKey,
      firstPublishedAt: {
        gte: new Date(entry.publishedAt.getTime() - windowMs),
        lte: new Date(entry.publishedAt.getTime() + windowMs),
      },
    },
    orderBy: { firstPublishedAt: 'asc' },
  });

  // 2. Otherwise, semantic matching through the LLM judge (BR-002) — best-effort.
  if (!event && isEventMatchingEnabled()) {
    try {
      event = await findMatchingEvent(prisma, {
        title: claim.title,
        summary: claim.summary,
        lang: entry.lang,
        publishedAt: entry.publishedAt,
      });
    } catch (err) {
      captureError(err, { step: 'match', fluxId: flux.id });
      console.warn(
        `[aggregator] matching failed for "${claim.title.slice(0, 40)}": ${
          err instanceof Error ? err.message : String(err)
        }`,
      );
    }
  }

  let outcome: IngestOutcome;
  if (!event) {
    event = await prisma.event.create({
      data: {
        title: claim.title,
        summary: claim.summary || null,
        dominantMediaType: entry.mediaType,
        category: (claim.category as EventCategory | undefined) ?? null,
        firstPublishedAt: entry.publishedAt,
        lang: entry.lang ?? 'und',
        dedupKey,
        places: toJson(claim.places),
        entities: toJson(claim.entities),
      },
    });
    outcome = 'created';
  } else {
    outcome = 'updated';
    if (entry.publishedAt < event.firstPublishedAt) {
      await prisma.event.update({
        where: { id: event.id },
        data: { firstPublishedAt: entry.publishedAt },
      });
    }
  }

  // Coverage (unique event+source+url): if it already existed, not a real change.
  const key = { eventId_sourceId_url: { eventId: event.id, sourceId: source.id, url: entry.url } };
  const already = await prisma.eventSource.findUnique({ where: key });
  await prisma.eventSource.upsert({
    where: key,
    create: {
      eventId: event.id,
      sourceId: source.id,
      fluxId: flux.id,
      mediaType: entry.mediaType,
      url: entry.url,
      title: claim.title,
      summary: claim.summary || null,
      publishedAt: entry.publishedAt,
      ...(signals ? { signals: toJson(signals) } : {}),
      raw: toJson({ ...entry.raw, claim }),
    },
    update: {
      title: claim.title,
      summary: claim.summary || null,
      ...(signals ? { signals: toJson(signals) } : {}),
    },
  });

  await recomputeRoles(prisma, event.id);

  if (already && outcome === 'updated') return { outcome: 'noop', event };
  return { outcome, event };
}

/**
 * Ingests a normalized entry: resolves the source, splits the item into claims
 * (BR-005), then ingests each claim. An item can therefore feed several events.
 */
async function ingestEntry(
  prisma: PrismaClient,
  flux: Flux,
  entry: NormalizedEntry,
): Promise<IngestResult[]> {
  // Item already ingested (same URL, any flux): skip it BEFORE paying the LLM.
  // Overlapping fluxes (e.g. "Le Devoir — Manchettes" ⊃ "Le Devoir — Politique")
  // and watermark replays would otherwise re-extract the same item.
  const known = await prisma.eventSource.findFirst({
    where: { url: entry.url },
    select: { id: true },
  });
  if (known) return [];

  const source = await resolveSource(prisma, flux, entry);

  let claims: ExtractedClaim[];
  // Item reliability signals (BR-012), produced by the same call as the claims.
  let signals: ArticleSignals | null = null;
  if (isClaimExtractionEnabled()) {
    try {
      ({ claims, signals } = await extractClaims({
        title: entry.title,
        summary: entry.summary,
        lang: entry.lang,
        mediaType: entry.mediaType,
      }));
      // Empty list = the agent judges that no event is reported → item skipped.
    } catch (err) {
      captureError(err, { step: 'extract_claims', fluxId: flux.id });
      console.warn(
        `[aggregator] extraction failed for "${entry.title.slice(0, 40)}": ${
          err instanceof Error ? err.message : String(err)
        }`,
      );
      claims = [fallbackClaim(entry)];
    }
  } else {
    claims = [fallbackClaim(entry)];
  }

  const results: IngestResult[] = [];
  for (const claim of claims) {
    results.push(await ingestClaim(prisma, flux, source, entry, claim, signals));
  }
  return results;
}

/**
 * Runs a flux end to end: fetch → normalization → decomposition +
 * matching → indexing, then logs a `FluxRun` and updates the flux state.
 * Core reused by the Inngest `flux-run` function and by the `ingest:once` script.
 */
export function runFlux(fluxId: string, trigger: RunTrigger = 'SCHEDULED'): Promise<FluxRun> {
  // The LLM traces (Langfuse) emitted during this run carry the flux and the trigger.
  return withTraceContext({ fluxId, trigger }, () => runFluxTraced(fluxId, trigger));
}

async function runFluxTraced(fluxId: string, trigger: RunTrigger): Promise<FluxRun> {
  const prisma = getPrisma();
  const flux = await prisma.flux.findUnique({ where: { id: fluxId } });
  if (!flux) throw new Error(`Flux not found: ${fluxId}`);

  const startedAt = new Date();
  await prisma.flux.update({ where: { id: fluxId }, data: { status: 'RUNNING' } });

  let fetched = 0;
  let created = 0;
  let updated = 0;
  let skipped = 0;
  let fatalError: string | null = null;
  let rateLimit: FeedHttpError | null = null;
  const itemErrors: string[] = [];
  const touched = new Set<string>();

  try {
    const connector = getConnector(flux.kind);
    const config = connector.validateConfig(flux.config);
    const entries = await connector.fetch(config, flux.lastSuccessAt ?? undefined);
    fetched = entries.length;

    for (const entry of entries) {
      try {
        const normalized = connector.normalize(entry);
        if (!normalized || !isHttpUrl(normalized.url)) continue;
        const results = await ingestEntry(prisma, flux, normalized);
        if (results.length === 0) {
          skipped += 1; // item already ingested, or without a reported event
          continue;
        }
        for (const { outcome, event } of results) {
          // Only events that actually gained a coverage need a new synthesis.
          if (outcome !== 'noop') touched.add(event.id);
          if (outcome === 'created') created += 1;
          else if (outcome === 'updated') updated += 1;
          else skipped += 1;
        }
      } catch (err) {
        captureError(err, { step: 'ingest_item', fluxId });
        itemErrors.push(err instanceof Error ? err.message : String(err));
      }
    }
  } catch (err) {
    if (err instanceof FeedHttpError && err.isRateLimited) rateLimit = err;
    captureError(err, { step: 'flux_run', fluxId, fluxKind: flux.kind });
    fatalError = err instanceof Error ? err.message : String(err);
  }

  // Synthesis (BR-006) of the touched events that reach ≥2 coverages — best-effort.
  if (!fatalError && isSynthesisEnabled()) {
    for (const eventId of touched) {
      try {
        await synthesizeEventById(prisma, eventId);
      } catch (err) {
        captureError(err, { step: 'synthesize', fluxId, eventId });
        console.warn(
          `[aggregator] synthesis failed for ${eventId}: ${
            err instanceof Error ? err.message : String(err)
          }`,
        );
      }
    }
  }

  // Newsroom scores (BR-011): each one's corroboration depends on the others.
  if (touched.size > 0) {
    try {
      await recomputeSourceScores(prisma);
    } catch (err) {
      captureError(err, { step: 'source_scores', fluxId });
    }
  }

  const finishedAt = new Date();
  const status = fatalError ? 'ERROR' : itemErrors.length > 0 ? 'PARTIAL' : 'SUCCESS';
  const cronNext = computeNextRunAt(flux.schedule, finishedAt);
  const nextRunAt = rateLimit
    ? rateLimitedNextRunAt(cronNext, rateLimit, flux.lastError, finishedAt)
    : cronNext;

  const run = await prisma.fluxRun.create({
    data: {
      fluxId,
      startedAt,
      finishedAt,
      status,
      fetchedCount: fetched,
      eventsCreated: created,
      eventsUpdated: updated,
      skippedCount: skipped,
      error: fatalError ?? (itemErrors.length > 0 ? `${itemErrors.length} item(s) failed` : null),
      trigger,
    },
  });

  await prisma.flux.update({
    where: { id: fluxId },
    data: {
      status: status === 'ERROR' ? 'ERROR' : 'IDLE',
      lastRunAt: finishedAt,
      lastSuccessAt: fatalError ? flux.lastSuccessAt : finishedAt,
      nextRunAt,
      lastError: fatalError,
    },
  });

  captureEvent('flux_run_finished', {
    fluxId,
    fluxKind: flux.kind,
    trigger,
    status,
    fetched,
    created,
    updated,
    skipped,
    itemErrors: itemErrors.length,
    durationMs: finishedAt.getTime() - startedAt.getTime(),
  });

  return run;
}
