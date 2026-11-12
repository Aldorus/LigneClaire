/**
 * Open Graph / Twitter tags of the public app, injected server-side (Vercel
 * middleware): share bots (Facebook, LinkedIn, Slack, X, WhatsApp…)
 * do not run the SPA's JavaScript. Pure module, no dependencies.
 */

export const SITE_NAME = 'Ligne Claire';
export const SITE_DESCRIPTION =
  "Comprendre un événement dans son contexte : où ça se passe, quels récits s'opposent, et la fiabilité des sources.";

export interface PageMeta {
  title: string;
  description: string;
  /** Absolute canonical URL of the page. */
  url: string;
  /** Absolute URL of the share image (1200×630). */
  image: string;
  imageAlt: string;
  type: 'website' | 'article';
  /** ISO 8601, for `article:published_time`. */
  publishedAt?: string | null;
}

/** Escapes a value meant for an HTML attribute or text. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Truncates cleanly (on a word) for share descriptions. */
export function truncate(text: string, max: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

export function renderMeta(meta: PageMeta): string {
  const tags: [string, string, string][] = [
    ['name', 'description', meta.description],
    ['property', 'og:site_name', SITE_NAME],
    ['property', 'og:type', meta.type],
    ['property', 'og:title', meta.title],
    ['property', 'og:description', meta.description],
    ['property', 'og:url', meta.url],
    ['property', 'og:image', meta.image],
    ['property', 'og:image:width', '1200'],
    ['property', 'og:image:height', '630'],
    ['property', 'og:image:alt', meta.imageAlt],
    ['property', 'og:locale', 'fr_CA'],
    ['property', 'og:locale:alternate', 'en_CA'],
    ['name', 'twitter:card', 'summary_large_image'],
    ['name', 'twitter:title', meta.title],
    ['name', 'twitter:description', meta.description],
    ['name', 'twitter:image', meta.image],
  ];
  if (meta.type === 'article' && meta.publishedAt) {
    tags.push(['property', 'article:published_time', meta.publishedAt]);
  }
  const lines = tags.map(
    ([attr, key, value]) => `<meta ${attr}="${key}" content="${escapeHtml(value)}" />`,
  );
  lines.push(`<link rel="canonical" href="${escapeHtml(meta.url)}" />`);
  return lines.join('\n    ');
}

const BLOCK = /<!-- og:start -->[\s\S]*?<!-- og:end -->/;
const TITLE = /<title>[\s\S]*?<\/title>/;

/**
 * Replaces the `<!-- og:start --> … <!-- og:end -->` block of `index.html` and the
 * `<title>` with the page's tags. Without markers, returns the HTML intact.
 */
export function injectMeta(html: string, meta: PageMeta): string {
  if (!BLOCK.test(html)) return html;
  const pageTitle = meta.title === SITE_NAME ? SITE_NAME : `${meta.title} — ${SITE_NAME}`;
  return html
    .replace(BLOCK, `<!-- og:start -->\n    ${renderMeta(meta)}\n    <!-- og:end -->`)
    .replace(TITLE, `<title>${escapeHtml(pageTitle)}</title>`);
}

/** Default site metadata (home, search, event not found). */
export function siteMeta(origin: string, path = '/'): PageMeta {
  return {
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    url: new URL(path, origin).toString(),
    image: new URL('/api/og', origin).toString(),
    imageAlt: `${SITE_NAME} — l'actualité sur une carte, avec ses sources et leur fiabilité`,
    type: 'website',
  };
}

export interface EventSummary {
  id: string;
  title: string;
  summary: string | null;
  publishedAt: string;
}

/** Metadata of an event page. */
export function eventMeta(origin: string, event: EventSummary): PageMeta {
  return {
    title: truncate(event.title, 110),
    description: truncate(event.summary || SITE_DESCRIPTION, 200),
    url: new URL(`/event/${event.id}`, origin).toString(),
    image: new URL(`/api/og?id=${encodeURIComponent(event.id)}`, origin).toString(),
    imageAlt: truncate(event.title, 140),
    type: 'article',
    publishedAt: event.publishedAt,
  };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isEventId = (id: string): boolean => UUID.test(id);
