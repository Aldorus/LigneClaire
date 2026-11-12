import { describe, expect, it } from 'vitest';
import { eventMeta, injectMeta, isEventId, siteMeta, truncate } from './meta.js';

const HTML = `<html><head><title>Ligne Claire</title>
<!-- og:start --><meta property="og:title" content="Ligne Claire" /><!-- og:end -->
</head><body></body></html>`;

const event = {
  id: '162986ac-f534-4dbf-839e-729953b566ab',
  title: 'Budget fédéral : dépôt le 5 novembre',
  summary: 'Le gouvernement déposera son budget le 5 novembre.',
  publishedAt: '2026-10-20T16:00:00.000Z',
};

describe('injectMeta', () => {
  it("replaces the block and the title with the event's tags", () => {
    const out = injectMeta(HTML, eventMeta('https://ligneclaire.ca', event));
    expect(out).toContain('<title>Budget fédéral : dépôt le 5 novembre — Ligne Claire</title>');
    expect(out).toContain(
      '<meta property="og:image" content="https://ligneclaire.ca/api/og?id=162986ac-f534-4dbf-839e-729953b566ab" />',
    );
    expect(out).toContain('<meta property="og:type" content="article" />');
    expect(out).toContain(
      '<meta property="article:published_time" content="2026-10-20T16:00:00.000Z" />',
    );
    expect(out).toContain(
      '<link rel="canonical" href="https://ligneclaire.ca/event/162986ac-f534-4dbf-839e-729953b566ab" />',
    );
    expect(out.match(/og:title/g)).toHaveLength(1);
  });

  it('escapes content coming from articles (no HTML injection)', () => {
    const out = injectMeta(
      HTML,
      eventMeta('https://x.ca', { ...event, title: '"><script>alert(1)</script>' }),
    );
    expect(out).not.toContain('<script>');
    expect(out).toContain('&quot;&gt;&lt;script&gt;');
  });

  it('leaves the HTML intact without markers', () => {
    expect(injectMeta('<html></html>', siteMeta('https://x.ca'))).toBe('<html></html>');
  });

  it('produces absolute URLs for the site', () => {
    const m = siteMeta('https://ligneclaire.ca', '/search');
    expect(m.url).toBe('https://ligneclaire.ca/search');
    expect(m.image).toBe('https://ligneclaire.ca/api/og');
  });
});

describe('utilities', () => {
  it('truncates on a word boundary', () => {
    expect(truncate('un deux trois quatre cinq', 14)).toBe('un deux trois…');
  });
  it('only accepts UUID event ids', () => {
    expect(isEventId(event.id)).toBe(true);
    expect(isEventId('../../etc')).toBe(false);
  });
});
