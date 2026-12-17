import { describe, expect, it } from 'vitest';
import {
  computeArticleReliability,
  computeSourceReliability,
  parseReliabilityConfig,
  type SourceStats,
} from '../src/reliability.js';

const config = parseReliabilityConfig(undefined);

const base: SourceStats = {
  coverageType: 'NEWS',
  articles: 100,
  eligible: 80,
  corroborated: 40,
  multiSource: 30,
  primary: 15,
  analyzed: 60,
  meanQuality: 0.6,
};

describe('parseReliabilityConfig', () => {
  it('completes a partial config with the defaults', () => {
    const c = parseReliabilityConfig({ sourceWeights: { corroboration: 3 } });
    expect(c.sourceWeights).toEqual({ corroboration: 3, primacy: 1, articleQuality: 1 });
    expect(c.minArticles).toBe(15);
  });
  it('falls back to the defaults if the stored config is invalid', () => {
    expect(parseReliabilityConfig({ minArticles: -4 }).minArticles).toBe(15);
  });
});

describe('computeSourceReliability (BR-011)', () => {
  it('computes the weighted mean of the applicable factors', () => {
    const r = computeSourceReliability(base, config);
    // corroboration 40/80 = 0.5 · primacy 15/30 = 0.5 · quality 0.6
    expect(r.score).toBeCloseTo(0.533, 3);
    expect(r.confidence).toBe('MEDIUM');
  });

  it('honours the configured weights', () => {
    const c = parseReliabilityConfig({ sourceWeights: { corroboration: 0, primacy: 0 } });
    expect(computeSourceReliability(base, c).score).toBe(0.6);
  });

  it('neutralizes corroboration outside news', () => {
    const r = computeSourceReliability({ ...base, coverageType: 'FEATURE' }, config);
    expect(r.factors[0]).toMatchObject({
      key: 'corroboration',
      applicable: false,
      reason: 'NOT_NEWS',
    });
    expect(r.score).toBe(0.55);
  });

  it('neutralizes corroboration when there are no comparable outlets', () => {
    const r = computeSourceReliability({ ...base, eligible: 4, corroborated: 0 }, config);
    expect(r.factors[0]).toMatchObject({ applicable: false, reason: 'NO_PEERS' });
  });

  it('does not score without the intrinsic factor (article quality)', () => {
    const r = computeSourceReliability({ ...base, analyzed: 3 }, config);
    expect(r.factors[0]?.applicable).toBe(true); // corroboration alone is not enough
    expect(r.score).toBeNull();
    expect(r.confidence).toBeNull();
  });

  it('applies the manual override while keeping the computed score for the explanation', () => {
    const r = computeSourceReliability(
      { ...base, manualOverride: { score: 0.9, reason: 'Reference agency' } },
      config,
    );
    expect(r.score).toBe(0.9);
    expect(r.factors.at(-1)).toMatchObject({ key: 'manualOverride', detail: { computed: 0.533 } });
  });
});

describe('computeArticleReliability (BR-012)', () => {
  const signals = { sensationalism: 0.2, attribution: 0.8, factuality: 0.8, aiDisclosure: false };

  it('combines signals, corroboration and the newsroom score', () => {
    const r = computeArticleReliability({ signals, eventSources: 3, sourceScore: 0.5 }, config);
    // signals 0.8 · corroboration 1 · newsroom 0.5
    expect(r.score).toBeCloseTo(0.767, 3);
    expect(r.confidence).toBe('MEDIUM');
  });

  it('does not penalize an event covered by a single newsroom', () => {
    const r = computeArticleReliability({ signals, eventSources: 1, sourceScore: null }, config);
    // only the signals apply (0.8); corroboration is not applicable
    expect(r.score).toBeCloseTo(0.8, 3);
    const c = r.factors.find((f) => f.key === 'corroboration');
    expect(c?.applicable).toBe(false);
    expect(c?.reason).toBe('SINGLE_SOURCE');
  });

  it('does not score on corroboration alone', () => {
    const r = computeArticleReliability(
      { signals: null, eventSources: 4, sourceScore: null },
      config,
    );
    expect(r.score).toBeNull();
  });
});
