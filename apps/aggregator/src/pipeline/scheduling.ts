import parser from 'cron-parser';
import type { FeedHttpError } from '../connectors/http.js';

/**
 * Computes a flux's next due date from its `schedule` (cron).
 * Returns null if the expression is invalid (the flux will not be rescheduled).
 */
export function computeNextRunAt(schedule: string, from: Date = new Date()): Date | null {
  try {
    return parser.parseExpression(schedule, { currentDate: from }).next().toDate();
  } catch {
    return null;
  }
}

/** Minimum backoff after a rate-limited fetch (429/503); doubled if the previous run was too. */
const RATE_LIMIT_BACKOFF_MS = 2 * 3600 * 1000;
const RATE_LIMIT_BACKOFF_MAX_MS = 12 * 3600 * 1000;

/**
 * Next due date after a rate-limited fetch: never before the server's `Retry-After`
 * nor the backoff (escalating when the previous run was already rate-limited),
 * nor before the regular cron slot.
 */
export function rateLimitedNextRunAt(
  cronNext: Date | null,
  err: FeedHttpError,
  previousError: string | null,
  now: Date,
): Date {
  const repeated = previousError !== null && /HTTP (429|503)\b/.test(previousError);
  const backoff = Math.min(
    RATE_LIMIT_BACKOFF_MAX_MS,
    Math.max(err.retryAfterMs ?? 0, RATE_LIMIT_BACKOFF_MS * (repeated ? 2 : 1)),
  );
  const earliest = now.getTime() + backoff;
  return cronNext && cronNext.getTime() > earliest ? cronNext : new Date(earliest);
}
