import { next } from '@vercel/functions';
// `.js` extensions required: the middleware runs on Node.js as ESM (package
// `"type": "module"`), which does not resolve extensionless relative imports.
import { fetchOgEvent } from './og/event.js';
import { eventMeta, injectMeta, siteMeta } from './og/meta.js';

/**
 * Vercel middleware (Routing Middleware): injects the Open Graph / Twitter tags
 * into the SPA's HTML, so that share previews work (bots do not run
 * JavaScript). Event pages → the event's title, summary and image;
 * other pages → the site's tags, with absolute URLs.
 *
 * Only applies to HTML pages (not to assets, the API or files).
 */
export const config = {
  matcher: ['/', '/search', '/event/:id*'],
};

export default async function middleware(request: Request): Promise<Response> {
  // Safety net: a share preview must NEVER take the site down. On
  // error, the request continues normally (index.html and default tags).
  try {
    return await withOgTags(request);
  } catch (err) {
    console.error('[og-middleware] falling back without dynamic tags:', err);
    return next();
  }
}

async function withOgTags(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const origin = url.origin;

  // This deployment's `index.html` (served statically, outside the matcher).
  // Cookies forwarded: on a protected preview deployment, the subrequest must get through.
  const page = await fetch(new URL('/index.html', origin), {
    headers: { accept: 'text/html', cookie: request.headers.get('cookie') ?? '' },
    signal: AbortSignal.timeout(3000),
  });
  if (!page.ok) {
    console.error(`[og-middleware] index.html → HTTP ${page.status}, repli`);
    return next();
  }
  const html = await page.text();

  const match = url.pathname.match(/^\/event\/([^/]+)\/?$/);
  const event = match?.[1] ? await fetchOgEvent(decodeURIComponent(match[1])) : null;
  const meta = event ? eventMeta(origin, event) : siteMeta(origin, url.pathname);

  return new Response(injectMeta(html, meta), {
    status: 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      // Short shared cache: an event's title / summary may be re-synthesized.
      'cache-control': 'public, max-age=0, s-maxage=300, stale-while-revalidate=3600',
    },
  });
}
