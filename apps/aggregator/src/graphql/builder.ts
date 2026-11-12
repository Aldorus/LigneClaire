import SchemaBuilder from '@pothos/core';
import type { AuthUser } from '@ligne-claire/auth';
import type { PrismaClient } from '@ligne-claire/db';
import { DateTimeResolver, JSONResolver } from 'graphql-scalars';

export interface Context {
  prisma: PrismaClient;
  user: AuthUser | null;
}

/**
 * Pothos builder (code-first schema). The produced schema must stay compliant with
 * the SDL of `@ligne-claire/graphql-contracts` — checked by a test (schema.test.ts).
 */
export const builder = new SchemaBuilder<{
  Context: Context;
  DefaultFieldNullability: false;
  Scalars: {
    DateTime: { Input: Date; Output: Date };
    JSON: { Input: unknown; Output: unknown };
  };
}>({
  // Non-nullable fields by default (aligned with the SDL); optional fields are
  // explicitly marked `nullable: true`.
  defaultFieldNullability: false,
});

builder.addScalarType('DateTime', DateTimeResolver);
builder.addScalarType('JSON', JSONResolver);
