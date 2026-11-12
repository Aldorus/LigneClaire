/** Reading and phrasing of a newsroom's "why this score" (BR-011). */

export interface StoredFactor {
  key: string;
  applicable: boolean;
  value: number | null;
  weight: number;
  reason: string | null;
  detail: Record<string, number | string | null>;
}

export interface StoredScoreFactors {
  factors: StoredFactor[];
  confidence: string | null;
  articles: number;
  computedAt: string | null;
  manualOverride: { score: number; reason: string | null } | null;
}

/** Lenient reading of `Source.scoreFactors` (JSON). */
export function readScoreFactors(raw: unknown): StoredScoreFactors {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Partial<StoredScoreFactors>;
  return {
    factors: Array.isArray(o.factors) ? o.factors : [],
    confidence: o.confidence ?? null,
    articles: typeof o.articles === 'number' ? o.articles : 0,
    computedAt: o.computedAt ?? null,
    manualOverride: o.manualOverride ?? null,
  };
}

export const FACTOR_LABEL: Record<string, string> = {
  corroboration: 'Corroboration',
  primacy: 'Primacy',
  articleQuality: 'Article quality',
  manualOverride: 'Manual adjustment',
};

export const COVERAGE_TYPE_OPTIONS = [
  { value: 'NEWS', label: 'News' },
  { value: 'FEATURE', label: 'Feature / culture / popular science' },
];

export const AI_POLICY_OPTIONS = [
  { value: 'UNDECLARED', label: 'Undeclared' },
  { value: 'NONE', label: 'No use of AI' },
  { value: 'ASSISTED', label: 'AI-assisted' },
  { value: 'GENERATED', label: 'AI-generated content' },
];

const n = (f: StoredFactor, k: string) => f.detail?.[k] ?? 0;

/** Explanation sentence of a factor, or the reason why it does not apply. */
export function factorExplanation(f: StoredFactor): string {
  if (f.key === 'manualOverride') {
    return `Reason: ${f.reason ?? '—'} (computed score: ${
      f.detail?.computed == null ? 'none' : `${Math.round(Number(f.detail.computed) * 100)} %`
    })`;
  }
  if (!f.applicable) {
    switch (f.reason) {
      case 'NOT_NEWS':
        return 'Not applicable: feature / culture content.';
      case 'NO_PEERS':
        return `Not applicable: ${n(f, 'count')} corroborable article(s) out of ${n(f, 'required')} required — fewer than ${n(f, 'peers')} other comparable newsrooms (same section, same language).`;
      default:
        return `Insufficient data: ${n(f, 'count')} out of ${n(f, 'required')} required.`;
    }
  }
  switch (f.key) {
    case 'corroboration':
      return `${n(f, 'corroborated')} of its ${n(f, 'total')} corroborable articles picked up by another newsroom.`;
    case 'primacy':
      return `Original source on ${n(f, 'primary')} of the ${n(f, 'total')} shared stories.`;
    case 'articleQuality':
      return `Average of ${n(f, 'analyzed')} analysed articles.`;
    default:
      return '';
  }
}
