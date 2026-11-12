import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildSchema, findBreakingChanges } from 'graphql';
import { describe, expect, it } from 'vitest';
import { schema as codeSchema } from '../src/graphql/schema.js';

// SDL = contract source of truth (packages/graphql-contracts).
const sdlPath = fileURLToPath(
  new URL('../../../packages/graphql-contracts/schema/aggregator.graphql', import.meta.url),
);
const sdlSchema = buildSchema(readFileSync(sdlPath, 'utf8'));

describe('aggregator schema (Pothos)', () => {
  it('stays compliant with the SDL, both ways (no contract divergence)', () => {
    // SDL → code: the code removed/changed nothing the contract promises.
    expect(findBreakingChanges(sdlSchema, codeSchema)).toEqual([]);
    // code → SDL: the code added nothing outside the contract.
    expect(findBreakingChanges(codeSchema, sdlSchema)).toEqual([]);
  });
});
