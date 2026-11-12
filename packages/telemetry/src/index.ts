import { PostHog } from 'posthog-node';

/**
 * Server telemetry (PostHog) shared by `core` and `aggregator`: errors
 * (unhandled exceptions + explicitly captured errors) and a few backend
 * usage events. Inactive without `POSTHOG_KEY` (local dev without an account):
 * every function becomes a no-op.
 *
 * Never any secret or raw payload in the sent properties.
 */

let client: PostHog | null = null;
let service = 'backend';

// Graceful shutdown: listening to SIGTERM/SIGINT removes Node's default exit, so the
// handler must flush the queues (PostHog + registered hooks) THEN exit.
const shutdownHooks: (() => Promise<void>)[] = [];
let signalsInstalled = false;

/** Registers a task to run on service shutdown (e.g. flushing the LLM traces). */
export function onShutdown(hook: () => Promise<void>): void {
  shutdownHooks.push(hook);
}

function installSignalHandlers(): void {
  if (signalsInstalled) return;
  signalsInstalled = true;
  const stop = (signal: NodeJS.Signals) => {
    const pending = [client?.shutdown(5_000), ...shutdownHooks.map((h) => h())];
    // Cap: never block shutdown for more than 8 s (Docker kills at 10 s).
    const timeout = new Promise((resolve) => setTimeout(resolve, 8_000).unref());
    void Promise.race([Promise.allSettled(pending), timeout]).finally(() =>
      process.exit(signal === 'SIGINT' ? 130 : 0),
    );
  };
  process.once('SIGTERM', stop);
  process.once('SIGINT', stop);
}

/** Initializes PostHog for this service (call once at startup). */
export function initTelemetry(serviceName: string): void {
  service = serviceName;
  installSignalHandlers();
  const key = process.env.POSTHOG_KEY;
  if (!key || client) return;
  client = new PostHog(key, {
    host: process.env.POSTHOG_HOST ?? 'https://eu.i.posthog.com',
    // Unhandled exceptions / rejected promises of the process → PostHog.
    enableExceptionAutocapture: true,
    flushAt: 20,
    flushInterval: 10_000,
  });
}

/** "Distinct" id for events without a user (jobs, pipeline). */
const systemId = () => `service:${service}`;

/**
 * Captures a handled error (catch) — e.g. a failing LLM step that falls back.
 * `userId`: the caller's internal id if known (never the email).
 */
export function captureError(
  error: unknown,
  properties: Record<string, unknown> = {},
  userId?: string,
): void {
  client?.captureException(error, userId ?? systemId(), { service, ...properties });
}

/** Server-side usage event (e.g. `flux_run_finished`). */
export function captureEvent(
  event: string,
  properties: Record<string, unknown> = {},
  userId?: string,
): void {
  client?.capture({
    distinctId: userId ?? systemId(),
    event,
    properties: { service, ...properties },
  });
}

/** Flushes the send queue (short scripts that end before the automatic flush). */
export async function shutdownTelemetry(): Promise<void> {
  await client?.shutdown(5_000);
}

type MaskFn = (error: unknown, message: string, isDev?: boolean) => Error;

/** "Expected" error (access denied, business/validation GraphQL error): not a bug. */
function isExpected(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  if (error.name === 'AuthorizationError') return true;
  // A deliberately thrown GraphQLError carries `extensions` (code, …) and
  // does not wrap another error.
  const e = error as Error & { originalError?: unknown; extensions?: Record<string, unknown> };
  if (e.originalError) return isExpected(e.originalError);
  return error.name === 'GraphQLError';
}

/**
 * Wraps Yoga's `maskError`: every UNEXPECTED resolver error is
 * sent to PostHog before being masked for the client (generic message).
 */
export function withErrorReporting(mask: MaskFn): MaskFn {
  return (error, message, isDev) => {
    if (!isExpected(error)) {
      const original = (error as { originalError?: unknown }).originalError ?? error;
      const path = (error as { path?: readonly (string | number)[] }).path;
      captureError(original, { source: 'graphql', path: path?.join('.') });
    }
    return mask(error, message, isDev);
  };
}
