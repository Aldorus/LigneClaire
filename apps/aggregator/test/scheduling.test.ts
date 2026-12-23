import { describe, expect, it } from 'vitest';
import { FeedHttpError } from '../src/connectors/http.js';
import { rateLimitedNextRunAt } from '../src/pipeline/scheduling.js';

const HOUR = 3600 * 1000;
const now = new Date('2026-12-23T10:00:00Z');
const err429 = (retryAfterMs: number | null = null) =>
  new FeedHttpError('Feed x: HTTP 429 Too Many Requests', 429, retryAfterMs);

describe('rateLimitedNextRunAt', () => {
  it('backs off 2 h instead of the next cron slot', () => {
    const cronNext = new Date(now.getTime() + 0.5 * HOUR);
    expect(rateLimitedNextRunAt(cronNext, err429(), null, now).getTime()).toBe(
      now.getTime() + 2 * HOUR,
    );
  });

  it('doubles the backoff when the previous run was already rate-limited', () => {
    const previous = 'Feed x: HTTP 429 Too Many Requests';
    expect(rateLimitedNextRunAt(null, err429(), previous, now).getTime()).toBe(
      now.getTime() + 4 * HOUR,
    );
  });

  it('honours a longer Retry-After, capped at 12 h', () => {
    expect(rateLimitedNextRunAt(null, err429(5 * HOUR), null, now).getTime()).toBe(
      now.getTime() + 5 * HOUR,
    );
    expect(rateLimitedNextRunAt(null, err429(48 * HOUR), null, now).getTime()).toBe(
      now.getTime() + 12 * HOUR,
    );
  });

  it('keeps the cron slot when it is later than the backoff', () => {
    const cronNext = new Date(now.getTime() + 3 * HOUR);
    expect(rateLimitedNextRunAt(cronNext, err429(), null, now)).toBe(cronNext);
  });
});
