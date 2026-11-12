import { createYoga, maskError } from 'graphql-yoga';
import { authenticateRequest } from '@ligne-claire/auth';
import { getPrisma } from '@ligne-claire/db';
import { withErrorReporting } from '@ligne-claire/telemetry';
import type { Context } from './graphql/builder.js';
import { schema } from './graphql/schema.js';

/**
 * Ops GraphQL server (Yoga) — consumed by `admin`.
 *
 * Note: the Inngest functions (`src/inngest/functions.ts`) are the durable
 * orchestration path; they are exposed through a dedicated Inngest handler
 * once deployed. In dev, `runFluxNow` runs the pipeline inline and the
 * `ingest:once` script indexes without an Inngest dev server.
 */
// Allowed CORS origins: env `CORS_ORIGINS` (comma-separated) in prod,
// otherwise the dev origins (web + admin).
const corsOrigins = (
  process.env.CORS_ORIGINS ??
  'http://localhost:5173,http://localhost:5174,http://localhost:4173,http://localhost:4174'
)
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

export const yoga = createYoga<Record<string, never>, Context>({
  schema,
  context: async ({ request }) => ({
    prisma: getPrisma(),
    user: await authenticateRequest(request.headers.get('authorization')),
  }),
  graphqlEndpoint: '/graphql',
  // Unexpected resolver errors → PostHog, then masked for the client.
  maskedErrors: { maskError: withErrorReporting(maskError) },
  cors: {
    origin: corsOrigins,
    credentials: true,
  },
});
