import { describe, expect, it } from 'vitest';
import { selectCoveragesForSynthesis } from '../src/pipeline/synthesis.js';

describe('selectCoveragesForSynthesis', () => {
  it('keeps every coverage under the cap', () => {
    expect(selectCoveragesForSynthesis([1, 2, 3], 8)).toEqual([1, 2, 3]);
  });

  it('keeps the first coverage and the most recent ones above the cap', () => {
    const coverages = Array.from({ length: 20 }, (_, i) => i + 1);
    expect(selectCoveragesForSynthesis(coverages, 4)).toEqual([1, 18, 19, 20]);
  });
});
