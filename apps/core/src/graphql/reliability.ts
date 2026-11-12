import type { EventSource, PrismaClient, Source } from '@ligne-claire/db';
import {
  articleSignalsSchema,
  computeArticleReliability,
  parseReliabilityConfig,
  RELIABILITY_CONFIG_KEY,
  type ReliabilityConfig,
  type ReliabilityFactor,
} from '@ligne-claire/domain';

/**
 * Reliability exposed to the public: newsroom score (BR-011, computed by
 * the aggregator and stored) and article score (BR-012, computed here on read
 * to follow the current configuration).
 */

export interface ReliabilityShape {
  displayScore: number | null;
  systemScore: number | null;
  primarySourceName: string | null;
  confidence: string | null;
  factors: ReliabilityFactor[];
  evaluatedOn: string | null;
}

/** Coverage + its source + the number of newsrooms covering the event (corroboration). */
export type CoverageShape = EventSource & { source: Source; eventSources: number };

// The configuration rarely changes: short cache to avoid one query per coverage.
const CONFIG_TTL_MS = 60_000;
let cached: { at: number; config: ReliabilityConfig } | null = null;

export async function getReliabilityConfig(prisma: PrismaClient): Promise<ReliabilityConfig> {
  if (cached && Date.now() - cached.at < CONFIG_TTL_MS) return cached.config;
  const row = await prisma.appSetting.findUnique({ where: { key: RELIABILITY_CONFIG_KEY } });
  cached = { at: Date.now(), config: parseReliabilityConfig(row?.value) };
  return cached.config;
}

interface StoredSourceFactors {
  factors?: ReliabilityFactor[];
  confidence?: string | null;
}

/** Newsroom score as computed by the aggregator (BR-011). */
export function sourceReliability(source: Source): ReliabilityShape {
  const stored = (source.scoreFactors ?? {}) as StoredSourceFactors;
  return {
    displayScore: source.systemScore,
    systemScore: source.systemScore,
    primarySourceName: source.name,
    confidence: source.systemScore == null ? null : (stored.confidence ?? null),
    factors: Array.isArray(stored.factors) ? stored.factors : [],
    evaluatedOn: 'ARTICLES',
  };
}

/** Score of an article (BR-012). */
export function articleReliability(
  coverage: CoverageShape,
  config: ReliabilityConfig,
): ReliabilityShape {
  const signals = articleSignalsSchema.safeParse(coverage.signals);
  const result = computeArticleReliability(
    {
      signals: signals.success ? signals.data : null,
      eventSources: coverage.eventSources,
      sourceScore: coverage.source.systemScore,
    },
    config,
  );
  return {
    displayScore: result.score,
    systemScore: result.score,
    primarySourceName: coverage.source.name,
    confidence: result.confidence,
    factors: result.factors,
    evaluatedOn: 'EXCERPT',
  };
}

/** Does the article declare any use of AI (BR-013)? */
export function articleDisclosesAi(coverage: EventSource): boolean {
  const signals = articleSignalsSchema.safeParse(coverage.signals);
  return signals.success && signals.data.aiDisclosure;
}

/** Coverages of an event, with the number of distinct newsrooms (corroboration). */
export async function loadCoverages(
  prisma: PrismaClient,
  eventId: string,
): Promise<CoverageShape[]> {
  const rows = await prisma.eventSource.findMany({
    where: { eventId },
    include: { source: true },
    orderBy: { publishedAt: 'asc' },
  });
  const eventSources = new Set(rows.map((r) => r.sourceId)).size;
  return rows.map((r) => ({ ...r, eventSources }));
}
