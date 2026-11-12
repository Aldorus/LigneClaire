import type { Prisma, PrismaClient } from '@ligne-claire/db';
import {
  computeSourceReliability,
  parseReliabilityConfig,
  RELIABILITY_CONFIG_KEY,
  signalsQuality,
  type ReliabilityConfig,
} from '@ligne-claire/domain';

/**
 * Newsroom scores (BR-011): SQL aggregates per source (corroboration, primacy,
 * mean article signals), then the shared pure computation (`@ligne-claire/domain`).
 * Result stored on `Source.systemScore` + `Source.scoreFactors` (the "why").
 */

/** Effective configuration (database, otherwise defaults). */
export async function loadReliabilityConfig(prisma: PrismaClient): Promise<ReliabilityConfig> {
  const row = await prisma.appSetting.findUnique({ where: { key: RELIABILITY_CONFIG_KEY } });
  return parseReliabilityConfig(row?.value);
}

interface SourceAggregate {
  source_id: string;
  articles: number;
  eligible: number;
  corroborated: number;
  multi_source: number;
  primary_count: number;
  analyzed: number;
  sensationalism: number | null;
  attribution: number | null;
  factuality: number | null;
}

interface StoredFactors {
  manualOverride?: { score: number; reason: string | null; at?: string };
}

/** Recomputes the score of every newsroom. Returns the number of sources scored. */
export async function recomputeSourceScores(prisma: PrismaClient): Promise<number> {
  const config = await loadReliabilityConfig(prisma);
  const rows = await prisma.$queryRaw<SourceAggregate[]>`
    WITH ev AS (
      SELECT e.id AS event_id, e.category, e.lang, COUNT(DISTINCT es.source_id) AS n
      FROM event e JOIN event_source es ON es.event_id = e.id
      GROUP BY e.id
    ),
    -- Newsrooms publishing in each section × language: an article is only corroborable
    -- if at least minPeers OTHER newsrooms cover the same section and language.
    peers AS (
      SELECT ev.category, ev.lang, COUNT(DISTINCT es.source_id) AS sources
      FROM ev JOIN event_source es USING (event_id)
      WHERE ev.category IS NOT NULL
      GROUP BY ev.category, ev.lang
    )
    SELECT es.source_id,
           COUNT(*)::int                                                   AS articles,
           COUNT(*) FILTER (WHERE p.sources > ${config.minPeers})::int     AS eligible,
           COUNT(*) FILTER (WHERE p.sources > ${config.minPeers} AND ev.n >= 2)::int AS corroborated,
           COUNT(*) FILTER (WHERE ev.n >= 2)::int                          AS multi_source,
           COUNT(*) FILTER (WHERE ev.n >= 2 AND es.role = 'PRIMARY')::int  AS primary_count,
           COUNT(es.signals)::int                                          AS analyzed,
           AVG((es.signals->>'sensationalism')::float)                     AS sensationalism,
           AVG((es.signals->>'attribution')::float)                        AS attribution,
           AVG((es.signals->>'factuality')::float)                         AS factuality
    FROM event_source es
    JOIN ev USING (event_id)
    LEFT JOIN peers p ON p.category = ev.category AND p.lang = ev.lang
    GROUP BY es.source_id`;
  const bySource = new Map(rows.map((r) => [r.source_id, r]));

  const sources = await prisma.source.findMany({
    select: { id: true, coverageType: true, scoreFactors: true },
  });
  let rated = 0;
  for (const source of sources) {
    const a = bySource.get(source.id);
    const stored = (source.scoreFactors ?? {}) as StoredFactors;
    const meanQuality =
      a &&
      a.analyzed > 0 &&
      a.sensationalism != null &&
      a.attribution != null &&
      a.factuality != null
        ? signalsQuality(
            {
              sensationalism: a.sensationalism,
              attribution: a.attribution,
              factuality: a.factuality,
              aiDisclosure: false,
            },
            config,
          )
        : null;
    const result = computeSourceReliability(
      {
        coverageType: source.coverageType,
        articles: a?.articles ?? 0,
        eligible: a?.eligible ?? 0,
        // An article is corroborated when its event is covered by another newsroom.
        corroborated: a?.corroborated ?? 0,
        multiSource: a?.multi_source ?? 0,
        primary: a?.primary_count ?? 0,
        analyzed: a?.analyzed ?? 0,
        meanQuality,
        manualOverride: stored.manualOverride ?? null,
      },
      config,
    );
    if (result.score != null) rated += 1;
    await prisma.source.update({
      where: { id: source.id },
      data: {
        systemScore: result.score,
        scoreFactors: {
          factors: result.factors,
          confidence: result.confidence,
          articles: a?.articles ?? 0,
          computedAt: new Date().toISOString(),
          ...(stored.manualOverride ? { manualOverride: stored.manualOverride } : {}),
        } as unknown as Prisma.InputJsonValue,
      },
    });
  }
  return rated;
}
