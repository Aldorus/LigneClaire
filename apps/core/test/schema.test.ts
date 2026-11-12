import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildSchema, findBreakingChanges } from 'graphql';
import { describe, expect, it } from 'vitest';
import { schema as codeSchema } from '../src/graphql/schema.js';

const sdlPath = fileURLToPath(
  new URL('../../../packages/graphql-contracts/schema/core.graphql', import.meta.url),
);
const sdlSchema = buildSchema(readFileSync(sdlPath, 'utf8'));

describe('core schema (Pothos)', () => {
  it('stays compliant with the SDL, both ways (no contract divergence)', () => {
    expect(findBreakingChanges(sdlSchema, codeSchema)).toEqual([]);
    expect(findBreakingChanges(codeSchema, sdlSchema)).toEqual([]);
  });
});
