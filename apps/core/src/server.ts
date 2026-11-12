import { createYoga, maskError } from 'graphql-yoga';
import { authenticateRequest } from '@ligne-claire/auth';
import { getPrisma } from '@ligne-claire/db';
import { withErrorReporting } from '@ligne-claire/telemetry';
import type { Context } from './graphql/builder.js';
import { schema } from './graphql/schema.js';

// Allowed CORS origins: env `CORS_ORIGINS` (comma-separated) in prod,
// otherwise the default dev origins.
const corsOrigins = (process.env.CORS_ORIGINS ?? 'http://localhost:5173,http://localhost:4173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

/** Product GraphQL server (Yoga) — consumed by `web` (and `admin`). */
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
