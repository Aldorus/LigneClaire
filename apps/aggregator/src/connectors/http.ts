/**
 * HTTP fetching of feeds (RSS/Atom/podcast/YouTube), bounded by an OVERALL
 * timeout (connection + headers + body) via `AbortSignal.timeout`.
 *
 * Why not `rss-parser.parseURL`: its `timeout` rejects the promise but never
 * aborts the request — the socket stays open (leak in the dispatcher, script
 * processes that never exit). Here the abort destroys the connection.
 */

/** Default timeout of a feed fetch (ms). */
export const FEED_FETCH_TIMEOUT_MS = 15_000;

// Many sites return 403 without a "browser" User-Agent.
export const BROWSER_USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

const DEFAULT_ACCEPT =
  'application/rss+xml, application/atom+xml, application/xml;q=0.9, text/xml;q=0.9, */*;q=0.8';

export interface FetchFeedOptions {
  timeoutMs?: number;
  headers?: Record<string, string>;
}

/** Non-2xx response of a feed, with the server's `Retry-After` hint when present. */
export class FeedHttpError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly retryAfterMs: number | null,
  ) {
    super(message);
    this.name = 'FeedHttpError';
  }

  /** The server asks us to slow down (rate limit / temporary overload). */
  get isRateLimited(): boolean {
    return this.status === 429 || this.status === 503;
  }
}

/** `Retry-After` header (delta-seconds or HTTP date) → milliseconds, or null. */
export function parseRetryAfter(value: string | null, now: number = Date.now()): number | null {
  if (!value) return null;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const date = Date.parse(value);
  return Number.isNaN(date) ? null : Math.max(0, date - now);
}

/**
 * Minimum spacing between two requests to the same host. Google News rate-limits
 * datacenter IPs aggressively: the Google News fluxes (La Presse, Le Devoir,
 * National Post) must never hit it in a burst.
 */
const HOST_MIN_INTERVAL_MS: Record<string, number> = {
  'news.google.com': 10_000,
};

// Next free request slot per throttled host (in-process).
const nextSlotByHost = new Map<string, number>();

/** Waits for the host's next request slot (reserved synchronously: safe under concurrency). */
async function waitForHostSlot(url: string): Promise<void> {
  let host: string;
  try {
    host = new URL(url).hostname;
  } catch {
    return;
  }
  const interval = HOST_MIN_INTERVAL_MS[host];
  if (!interval) return;
  const now = Date.now();
  const slot = Math.max(now, nextSlotByHost.get(host) ?? 0);
  nextSlotByHost.set(host, slot + interval);
  if (slot > now) await new Promise((resolve) => setTimeout(resolve, slot - now));
}

/** Charset from the Content-Type, otherwise the XML declaration, otherwise UTF-8. */
function detectCharset(contentType: string | null, head: string): string {
  const fromHeader = contentType?.match(/charset=["']?([\w.:-]+)/i)?.[1];
  const fromXml = head.match(/^\s*<\?xml[^>]*encoding=["']([\w.:-]+)["']/i)?.[1];
  return (fromHeader ?? fromXml ?? 'utf-8').toLowerCase();
}

function decode(bytes: Uint8Array, charset: string): string {
  try {
    return new TextDecoder(charset).decode(bytes);
  } catch {
    // Charset unknown to ICU: fall back to UTF-8.
    return new TextDecoder('utf-8').decode(bytes);
  }
}

/**
 * Downloads a feed's body (redirects followed). Fails with an explicit
 * error on a non-2xx status or when `timeoutMs` is exceeded.
 */
export async function fetchFeedText(url: string, options: FetchFeedOptions = {}): Promise<string> {
  const timeoutMs = options.timeoutMs ?? FEED_FETCH_TIMEOUT_MS;
  await waitForHostSlot(url);
  const signal = AbortSignal.timeout(timeoutMs);
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal,
      headers: { 'User-Agent': BROWSER_USER_AGENT, Accept: DEFAULT_ACCEPT, ...options.headers },
    });
    if (!res.ok) {
      // Release the connection without reading the body.
      await res.body?.cancel().catch(() => undefined);
      throw new FeedHttpError(
        `Feed ${url}: HTTP ${res.status}${res.statusText ? ` ${res.statusText}` : ''}`,
        res.status,
        parseRetryAfter(res.headers.get('retry-after')),
      );
    }
    // The signal also covers reading the body: a server that stalls
    // mid-transfer is interrupted.
    const bytes = new Uint8Array(await res.arrayBuffer());
    const head = new TextDecoder('latin1').decode(bytes.subarray(0, 200));
    const text = decode(bytes, detectCharset(res.headers.get('content-type'), head));
    // A dead feed URL often redirects to an HTML page: fail with a clear message
    // instead of a cryptic XML parser error.
    if (/^\s*(<!doctype html|<html[\s>])/i.test(text)) {
      throw new Error(`Feed ${url}: response is an HTML page, not a feed`);
    }
    return text;
  } catch (err) {
    if (signal.aborted) {
      throw new Error(`Feed ${url}: timed out after ${timeoutMs} ms`, { cause: err });
    }
    throw err;
  }
}
