import { describe, expect, it } from 'vitest';
import { pageArgs } from '../src/graphql/schema.js';

describe('pageArgs (public pagination bounds)', () => {
  it('uses the defaults without a page', () => {
    expect(pageArgs(undefined)).toEqual({ skip: 0, take: 20 });
  });

  it('caps oversized and negative values', () => {
    expect(pageArgs({ offset: 1e9, limit: 1e6 })).toEqual({ skip: 10_000, take: 100 });
    expect(pageArgs({ offset: -5, limit: -5 })).toEqual({ skip: 0, take: 1 });
  });
});
