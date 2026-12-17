import { z } from 'zod';

/**
 * Reliability — computing the scores and their "why" (BR-011 newsroom, BR-012 article).
 *
 * Pure functions, shared by `aggregator` (newsroom score, stored) and
 * `core` (article score, computed on read). The explanations are not
 * written here: each factor carries a key, a coded reason and numbers,
 * which the frontends turn into sentences (FR/EN).
 */

// --- Configuration (stored in the database, key `reliability`; defaults below) ---

const weight = z.number().min(0).max(10);

export const reliabilityConfigSchema = z.object({
  /** Minimum number of articles for a newsroom factor to be computed. */
  minArticles: z.number().int().min(1).default(15),
  /**
   * Minimum number of other newsrooms publishing in the same section and language for
   * an article to be "corroborable" (otherwise a lack of pickup proves nothing).
   */
  minPeers: z.number().int().min(1).default(3),
  /** Article volume from which the confidence is medium / high. */
  confidence: z
    .object({
      medium: z.number().int().min(1).default(50),
      high: z.number().int().min(1).default(150),
    })
    .default({}),
  /** Weights of the newsroom score factors (BR-011). */
  sourceWeights: z
    .object({
      corroboration: weight.default(1),
      primacy: weight.default(1),
      articleQuality: weight.default(1),
    })
    .default({}),
  /** Weights of the article score factors (BR-012). */
  articleWeights: z
    .object({
      signals: weight.default(1),
      corroboration: weight.default(1),
      source: weight.default(1),
    })
    .default({}),
  /** Weights of an article's quality sub-signals. */
  signalWeights: z
    .object({
      sensationalism: weight.default(1),
      attribution: weight.default(1),
      factuality: weight.default(1),
    })
    .default({}),
  /** Corroboration value of an event by its number of newsrooms (1, 2, 3+). */
  corroborationScale: z
    .tuple([z.number().min(0).max(1), z.number().min(0).max(1), z.number().min(0).max(1)])
    .default([0.4, 0.7, 1]),
});

export type ReliabilityConfig = z.infer<typeof reliabilityConfigSchema>;

export const RELIABILITY_CONFIG_KEY = 'reliability';

/** Effective configuration: stored values (partial or missing) completed with the defaults. */
export function parseReliabilityConfig(value: unknown): ReliabilityConfig {
  const parsed = reliabilityConfigSchema.safeParse(value ?? {});
  return parsed.success ? parsed.data : reliabilityConfigSchema.parse({});
}

// --- Common factor model ---

export type Confidence = 'LOW' | 'MEDIUM' | 'HIGH';

export interface ReliabilityFactor {
  /** E.g. `corroboration`, `primacy`, `articleQuality`, `signals`, `source`, `manualOverride`. */
  key: string;
  applicable: boolean;
  /** 0–1 value (null if not applicable). */
  value: number | null;
  weight: number;
  /** Coded reason, turned into a sentence by the frontend (e.g. `INSUFFICIENT_DATA`, `NOT_NEWS`). */
  reason: string | null;
  /** Numbers useful for the explanation (e.g. `{ corroborated: 12, total: 40 }`). */
  detail: Record<string, number | string | null>;
}

export interface ReliabilityResult {
  /** 0–1 score, null if no factor applies. */
  score: number | null;
  confidence: Confidence | null;
  factors: ReliabilityFactor[];
}

function weightedMean(factors: ReliabilityFactor[]): number | null {
  let sum = 0;
  let total = 0;
  for (const f of factors) {
    if (!f.applicable || f.value == null || f.weight <= 0) continue;
    sum += f.value * f.weight;
    total += f.weight;
  }
  return total > 0 ? sum / total : null;
}

const round = (n: number) => Math.round(n * 1000) / 1000;

function confidenceFor(articles: number, config: ReliabilityConfig): Confidence {
  if (articles >= config.confidence.high) return 'HIGH';
  if (articles >= config.confidence.medium) return 'MEDIUM';
  return 'LOW';
}

// --- Article signals (extracted by the decomposition agent, BR-012) ---

export const articleSignalsSchema = z.object({
  /** 0 = neutral headline, 1 = very sensationalist. */
  sensationalism: z.number().min(0).max(1),
  /** 0 = unsourced facts, 1 = facts attributed to named sources. */
  attribution: z.number().min(0).max(1),
  /** 0 = opinion, 1 = purely factual. */
  factuality: z.number().min(0).max(1),
  /** Explicit mention of AI use in the published content (BR-013). */
  aiDisclosure: z.boolean(),
});

export type ArticleSignals = z.infer<typeof articleSignalsSchema>;

/** 0–1 quality of an article from its signals (configurable weighting). */
export function signalsQuality(s: ArticleSignals, config: ReliabilityConfig): number {
  const w = config.signalWeights;
  const total = w.sensationalism + w.attribution + w.factuality;
  if (total <= 0) return 0.5;
  return (
    ((1 - s.sensationalism) * w.sensationalism +
      s.attribution * w.attribution +
      s.factuality * w.factuality) /
    total
  );
}

// --- Newsroom score (BR-011) ---

export interface SourceStats {
  /** `NEWS`: corroboration applies; `FEATURE` (narrative, culture, popular science): it does not. */
  coverageType: 'NEWS' | 'FEATURE';
  /** Number of its articles (coverages). */
  articles: number;
  /** Corroborable articles: enough comparable newsrooms in the catalogue (`minPeers`). */
  eligible: number;
  /** Among the corroborable ones, those whose event is covered by at least one other newsroom. */
  corroborated: number;
  /** Its articles on multi-source events… */
  multiSource: number;
  /** …of which those where it is PRIMARY (BR-001). */
  primary: number;
  /** Articles with analysed signals, and their mean quality (0–1). */
  analyzed: number;
  meanQuality: number | null;
  /** Manual adjustment (admin): replaces the computed score. */
  manualOverride?: { score: number; reason: string | null } | null;
}

export function computeSourceReliability(
  stats: SourceStats,
  config: ReliabilityConfig,
): ReliabilityResult {
  const min = config.minArticles;
  const w = config.sourceWeights;
  const factors: ReliabilityFactor[] = [];

  // Corroboration: only for news, and over a sufficient volume.
  if (stats.coverageType !== 'NEWS') {
    factors.push({
      key: 'corroboration',
      applicable: false,
      value: null,
      weight: w.corroboration,
      reason: 'NOT_NEWS',
      detail: {},
    });
  } else if (stats.articles < min) {
    factors.push({
      key: 'corroboration',
      applicable: false,
      value: null,
      weight: w.corroboration,
      reason: 'INSUFFICIENT_DATA',
      detail: { count: stats.articles, required: min },
    });
  } else if (stats.eligible < min) {
    // Too few comparable outlets in the catalogue: a lack of pickup proves nothing.
    factors.push({
      key: 'corroboration',
      applicable: false,
      value: null,
      weight: w.corroboration,
      reason: 'NO_PEERS',
      detail: { count: stats.eligible, required: min, peers: config.minPeers },
    });
  } else {
    factors.push({
      key: 'corroboration',
      applicable: true,
      value: round(stats.corroborated / stats.eligible),
      weight: w.corroboration,
      reason: null,
      detail: { corroborated: stats.corroborated, total: stats.eligible },
    });
  }

  // Primacy: share of multi-source events where it is the original source.
  factors.push(
    stats.multiSource < min
      ? {
          key: 'primacy',
          applicable: false,
          value: null,
          weight: w.primacy,
          reason: 'INSUFFICIENT_DATA',
          detail: { count: stats.multiSource, required: min },
        }
      : {
          key: 'primacy',
          applicable: true,
          value: round(stats.primary / stats.multiSource),
          weight: w.primacy,
          reason: null,
          detail: { primary: stats.primary, total: stats.multiSource },
        },
  );

  // Mean quality of the analysed articles.
  factors.push(
    stats.analyzed < min || stats.meanQuality == null
      ? {
          key: 'articleQuality',
          applicable: false,
          value: null,
          weight: w.articleQuality,
          reason: 'INSUFFICIENT_DATA',
          detail: { count: stats.analyzed, required: min },
        }
      : {
          key: 'articleQuality',
          applicable: true,
          value: round(stats.meanQuality),
          weight: w.articleQuality,
          reason: null,
          detail: { analyzed: stats.analyzed },
        },
  );

  // No score without the intrinsic factor (article quality): corroboration and
  // primacy depend on our catalogue; they adjust a score but do not create one.
  const intrinsic = factors.some((f) => f.key === 'articleQuality' && f.applicable);
  const computed = intrinsic ? weightedMean(factors) : null;
  const confidence = computed == null ? null : confidenceFor(stats.articles, config);

  if (stats.manualOverride) {
    factors.push({
      key: 'manualOverride',
      applicable: true,
      value: stats.manualOverride.score,
      weight: 0,
      reason: stats.manualOverride.reason,
      detail: { computed: computed == null ? null : round(computed) },
    });
    return { score: stats.manualOverride.score, confidence: confidence ?? 'LOW', factors };
  }
  return { score: computed == null ? null : round(computed), confidence, factors };
}

// --- Article score (BR-012) ---

export interface ArticleInput {
  signals: ArticleSignals | null;
  /** Number of distinct newsrooms covering the event. */
  eventSources: number;
  /** Newsroom score (BR-011), if any. */
  sourceScore: number | null;
}

export function computeArticleReliability(
  input: ArticleInput,
  config: ReliabilityConfig,
): ReliabilityResult {
  const w = config.articleWeights;
  const [, two, three] = config.corroborationScale;
  const factors: ReliabilityFactor[] = [
    input.signals
      ? {
          key: 'signals',
          applicable: true,
          value: round(signalsQuality(input.signals, config)),
          weight: w.signals,
          reason: null,
          detail: {
            sensationalism: input.signals.sensationalism,
            attribution: input.signals.attribution,
            factuality: input.signals.factuality,
          },
        }
      : {
          key: 'signals',
          applicable: false,
          value: null,
          weight: w.signals,
          reason: 'NOT_ANALYZED',
          detail: {},
        },
    {
      key: 'corroboration',
      // A single newsroom proves nothing (same principle as the newsroom score:
      // lack of pickup is not evidence): corroboration only raises the score from 2 newsrooms.
      applicable: input.eventSources >= 2,
      value: input.eventSources >= 3 ? three : input.eventSources === 2 ? two : null,
      weight: w.corroboration,
      reason: input.eventSources >= 2 ? null : 'SINGLE_SOURCE',
      detail: { sources: input.eventSources },
    },
    input.sourceScore != null
      ? {
          key: 'source',
          applicable: true,
          value: input.sourceScore,
          weight: w.source,
          reason: null,
          detail: {},
        }
      : {
          key: 'source',
          applicable: false,
          value: null,
          weight: w.source,
          reason: 'SOURCE_NOT_RATED',
          detail: {},
        },
  ];
  // Without signals or a newsroom score, corroboration alone is not enough to score.
  if (!input.signals && input.sourceScore == null) {
    return { score: null, confidence: null, factors };
  }
  const score = weightedMean(factors);
  return {
    score: score == null ? null : round(score),
    confidence: input.signals && input.sourceScore != null ? 'MEDIUM' : 'LOW',
    factors,
  };
}
