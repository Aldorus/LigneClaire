import Parser from 'rss-parser';
import { podcastRssConfigSchema, type PodcastRssConfig } from '@ligne-claire/domain';
import { fetchFeedText } from './http.js';
import { takeRecent, type FluxConnector, type NormalizedEntry, type RawEntry } from './types.js';

/**
 * Podcast connector: a podcast IS an RSS feed (episodes with an audio enclosure).
 * Produces `mediaType: AUDIO` events, source = the show (feed title).
 */

type FeedInfo = { title?: string; link?: string };

interface PodcastItem {
  title?: string;
  link?: string;
  pubDate?: string;
  isoDate?: string;
  guid?: string;
  contentSnippet?: string;
  enclosure?: { url?: string; type?: string; length?: string };
  itunesDuration?: string;
}

// Downloaded through `fetchFeedText` (overall timeout); the parser only parses.
const parser: Parser<FeedInfo, PodcastItem> = new Parser({
  customFields: { item: [['itunes:duration', 'itunesDuration']] },
});

function hostFromUrl(url: string | undefined): string | undefined {
  if (!url) return undefined;
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return undefined;
  }
}

export const podcastConnector: FluxConnector<PodcastRssConfig> = {
  kind: 'PODCAST_RSS',

  validateConfig(config) {
    return podcastRssConfigSchema.parse(config);
  },

  async fetch(config, since) {
    const feed = await parser.parseString(await fetchFeedText(config.url));
    const feedInfo: FeedInfo = { title: feed.title, link: feed.link };
    const configSince = config.since ? new Date(config.since) : undefined;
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
    const item = entry as PodcastItem & { __feed?: FeedInfo; __lang?: string };
    const url = item.link ?? item.enclosure?.url;
    const title = item.title?.trim();
    const dateStr = item.isoDate ?? item.pubDate;
    if (!url || !title || !dateStr) return null;

    const showName = item.__feed?.title?.trim() ?? 'Podcast';
    const sourceDomain =
      hostFromUrl(item.__feed?.link) ??
      `${showName
        .toLowerCase()
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')}.podcast`;

    return {
      mediaType: 'AUDIO',
      url,
      title,
      summary: item.contentSnippet?.trim() || undefined,
      publishedAt: new Date(dateStr),
      lang: item.__lang,
      sourceName: showName,
      sourceDomain,
      raw: {
        guid: item.guid,
        audioUrl: item.enclosure?.url,
        duration: item.itunesDuration,
      },
    } satisfies NormalizedEntry;
  },
};
