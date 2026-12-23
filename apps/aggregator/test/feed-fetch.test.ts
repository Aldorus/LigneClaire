import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { FeedHttpError, fetchFeedText, parseRetryAfter } from '../src/connectors/http.js';

const RSS = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>Test</title>
<item><title>Montréal</title><link>https://example.com/a</link><pubDate>Mon, 20 Oct 2026 10:00:00 GMT</pubDate></item>
</channel></rss>`;

// Resolved when the connection of a /stall-tracked request is closed.
let trackedClosed: Promise<void> = Promise.resolve();

// Local server simulating healthy feeds and servers that stall.
const server = http.createServer((req, res) => {
  switch (req.url) {
    case '/stall-tracked':
      trackedClosed = new Promise((resolve) => res.on('close', () => resolve()));
      res.writeHead(200, { 'content-type': 'application/rss+xml' });
      res.write('<rss>');
      return;
    case '/ok':
      res.writeHead(200, { 'content-type': 'application/rss+xml; charset=utf-8' });
      res.end(RSS);
      return;
    case '/latin1':
      res.writeHead(200, { 'content-type': 'application/rss+xml; charset=ISO-8859-1' });
      res.end(Buffer.from(RSS.replace('UTF-8', 'ISO-8859-1'), 'latin1'));
      return;
    case '/redirect':
      res.writeHead(301, { location: '/ok' });
      res.end();
      return;
    case '/429':
      res.writeHead(429, { 'content-type': 'text/plain', 'retry-after': '120' });
      res.end('Too Many Requests');
      return;
    case '/stall-body':
      // Headers sent, body never finished.
      res.writeHead(200, { 'content-type': 'application/rss+xml' });
      res.write('<rss>');
      return;
    default:
      // /stall-headers: connection accepted, no response.
      return;
  }
});
let base = '';

beforeAll(async () => {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(async () => {
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
});

describe('fetchFeedText', () => {
  it('returns the body and follows redirects', async () => {
    expect(await fetchFeedText(`${base}/redirect`)).toContain('<title>Montréal</title>');
  });

  it('decodes the announced charset (ISO-8859-1)', async () => {
    expect(await fetchFeedText(`${base}/latin1`)).toContain('Montréal');
  });

  it('fails explicitly on a non-2xx HTTP status', async () => {
    await expect(fetchFeedText(`${base}/429`)).rejects.toThrow(/HTTP 429/);
  });

  it('exposes the status and Retry-After of a rate-limited response', async () => {
    const err = await fetchFeedText(`${base}/429`).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(FeedHttpError);
    expect((err as FeedHttpError).isRateLimited).toBe(true);
    expect((err as FeedHttpError).retryAfterMs).toBe(120_000);
  });

  it.each(['/stall-headers', '/stall-body'])(
    'fails with the overall timeout when the server stalls (%s)',
    async (path) => {
      const t0 = Date.now();
      await expect(fetchFeedText(`${base}${path}`, { timeoutMs: 300 })).rejects.toThrow(
        /timed out after 300 ms/,
      );
      expect(Date.now() - t0).toBeLessThan(2_000);
    },
  );

  it('leaves no connection open after a timeout', async () => {
    await expect(fetchFeedText(`${base}/stall-tracked`, { timeoutMs: 200 })).rejects.toThrow();
    // The abort destroys the socket client-side: the server sees the close
    // (with rss-parser.parseURL, it stayed open indefinitely).
    const closed = await Promise.race([
      trackedClosed.then(() => true),
      new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 1_000)),
    ]);
    expect(closed).toBe(true);
  });
});

describe('parseRetryAfter', () => {
  it('parses delta-seconds and HTTP dates', () => {
    const now = Date.parse('2026-12-23T10:00:00Z');
    expect(parseRetryAfter('30', now)).toBe(30_000);
    expect(parseRetryAfter('Wed, 23 Dec 2026 10:05:00 GMT', now)).toBe(300_000);
    expect(parseRetryAfter(null, now)).toBeNull();
    expect(parseRetryAfter('soon', now)).toBeNull();
  });
});
