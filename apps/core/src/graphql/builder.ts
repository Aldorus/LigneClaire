import SchemaBuilder from '@pothos/core';
import { DateTimeResolver, JSONResolver } from 'graphql-scalars';
import type { AuthUser } from '@ligne-claire/auth';
import type { PrismaClient } from '@ligne-claire/db';

export interface Context {
  prisma: PrismaClient;
  /** Authenticated user (verified Google ID token), or null if anonymous. */
  user: AuthUser | null;
}

/**
 * Pothos builder of the `core` product service. The produced schema must stay
 * compliant with the `core.graphql` SDL (checked by schema.test.ts).
 */
export const builder = new SchemaBuilder<{
  Context: Context;
  DefaultFieldNullability: false;
  Scalars: {
    DateTime: { Input: Date; Output: Date };
    JSON: { Input: unknown; Output: unknown };
  };
}>({
  defaultFieldNullability: false,
});

builder.addScalarType('DateTime', DateTimeResolver);
builder.addScalarType('JSON', JSONResolver);
