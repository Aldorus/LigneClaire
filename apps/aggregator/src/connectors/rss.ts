import Parser from 'rss-parser';
import { rssConfigSchema, type RssConfig } from '@ligne-claire/domain';
import { fetchFeedText } from './http.js';
import { takeRecent, type FluxConnector, type NormalizedEntry, type RawEntry } from './types.js';

/**
 * RSS connector. Handles both a publisher feed (a single source) and an
 * aggregator feed such as Google News (source carried by each item via `<source>`).
 */

type FeedInfo = { title?: string; link?: string };

// rss-parser exposes `source` as a custom field; with xml attributes it returns
// { _: "Name", $: { url } }, otherwise a plain string.
type ItemSource = string | { _?: string; $?: { url?: string } } | undefined;

interface RssItem {
  title?: string;
  link?: string;
  pubDate?: string;
  isoDate?: string;
  content?: string;
  contentSnippet?: string;
  guid?: string;
  source?: ItemSource;
}

// Downloaded through `fetchFeedText` (overall timeout); the parser only parses.
const parser: Parser<FeedInfo, RssItem> = new Parser({
  customFields: { item: [['source', 'source']] },
});

function hostFromUrl(url: string | undefined): string | undefined {
  if (!url) return undefined;
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return undefined;
  }
}

function slugDomain(name: string): string {
  const slug = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${slug || 'source'}.unknown`;
}

export const rssConnector: FluxConnector<RssConfig> = {
  kind: 'RSS',

  validateConfig(config) {
    return rssConfigSchema.parse(config);
  },

  async fetch(config, since) {
    const feed = await parser.parseString(await fetchFeedText(config.url));
    const feedInfo: FeedInfo = { title: feed.title, link: feed.link };
    const configSince = config.since ? new Date(config.since) : undefined;
    // Effective bound = the most recent of the run watermark and the config.
    const floor = [since, configSince]
      .filter((d): d is Date => d instanceof Date)
      .sort((a, b) => b.getTime() - a.getTime())[0];

    const recent = takeRecent(feed.items, (item) => item.isoDate ?? item.pubDate);
    return recent
      .filter((item) => {
        if (!floor) return true;
        const d = item.isoDate ?? item.pubDate;
        return d ? new Date(d) >= floor : true;
      })
      .map((item) => ({ ...item, __feed: feedInfo, __lang: config.lang }) as RawEntry);
  },

  normalize(entry) {
    const item = entry as RssItem & { __feed?: FeedInfo; __lang?: string };
    const url = item.link;
    const rawTitle = item.title?.trim();
    const dateStr = item.isoDate ?? item.pubDate;
    if (!url || !rawTitle || !dateStr) return null;

    // Source: first the item's <source> element (aggregators such as Google News),
    // otherwise the feed title (publisher RSS).
    let sourceName: string | undefined;
    let sourceUrl: string | undefined;
    const s = item.source;
    if (typeof s === 'string') {
      sourceName = s;
    } else if (s && typeof s === 'object') {
      sourceName = s._;
      sourceUrl = s.$?.url;
    }
    sourceName ??= item.__feed?.title;
    sourceUrl ??= item.__feed?.link;

    const finalSourceName = (sourceName ?? 'Unknown source').trim();
    const sourceDomain = hostFromUrl(sourceUrl) ?? slugDomain(finalSourceName);

    // Aggregator titles are often suffixed with " - Publisher": strip it.
    let title = rawTitle;
    if (sourceName) {
      const suffix = ` - ${sourceName}`;
      if (title.endsWith(suffix)) title = title.slice(0, -suffix.length).trim();
    }

    return {
      mediaType: 'ARTICLE',
      url,
      title,
      summary: item.contentSnippet?.trim() || undefined,
      publishedAt: new Date(dateStr),
      lang: item.__lang,
      sourceName: finalSourceName,
      sourceDomain,
      raw: {
        guid: item.guid,
        pubDate: item.pubDate,
        content: item.content,
        sourceUrl,
      },
    } satisfies NormalizedEntry;
  },
};
