/**
 * Database access (Prisma) — shared by `aggregator` and `core`.
 *
 * Re-exports the generated client and provides a lazy singleton to avoid
 * piling up connections in dev (hot reload).
 */
import { PrismaClient } from '@prisma/client';

export * from '@prisma/client';

let client: PrismaClient | undefined;

/** Returns the shared Prisma client (instantiated on first use). */
export function getPrisma(): PrismaClient {
  if (!client) {
    client = new PrismaClient();
  }
  return client;
}
