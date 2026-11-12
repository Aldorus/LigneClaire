import Parser from 'rss-parser';
import { youtubeConfigSchema, type YoutubeConfig } from '@ligne-claire/domain';
import { fetchFeedText } from './http.js';
import { takeRecent, type FluxConnector, type NormalizedEntry, type RawEntry } from './types.js';

/**
 * YouTube connector (MVP) through a channel's free RSS/Atom feed
 * (`feeds/videos.xml?channel_id=…`) — metadata, no API key or quota.
 *
 * Planned upgrade (Sources & connectors §2): YouTube Data API v3 for more
 * metadata (duration, tags) + on-demand transcription (BR-003).
 */

type FeedInfo = { title?: string; link?: string };

interface YtItem {
  title?: string;
  link?: string;
  pubDate?: string;
  isoDate?: string;
  id?: string;
  author?: string;
  'media:group'?: { 'media:description'?: string[] | string };
}

// Downloaded through `fetchFeedText` (overall timeout); the parser only parses.
const parser: Parser<FeedInfo, YtItem> = new Parser({
  customFields: { item: [['media:group', 'media:group']] },
});

function feedUrl(channelId: string): string {
  return `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`;
}

export const youtubeConnector: FluxConnector<YoutubeConfig> = {
  kind: 'YOUTUBE',

  validateConfig(config) {
    return youtubeConfigSchema.parse(config);
  },

  async fetch(config, since) {
    const feed = await parser.parseString(await fetchFeedText(feedUrl(config.channelId)));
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
      .map(
        (item) =>
          ({
            ...item,
            __feed: feedInfo,
            __lang: config.lang,
            __channelId: config.channelId,
          }) as RawEntry,
      );
  },

  normalize(entry) {
    const item = entry as YtItem & {
      __feed?: FeedInfo;
      __lang?: string;
      __channelId?: string;
    };
    const url = item.link;
    const title = item.title?.trim();
    const dateStr = item.isoDate ?? item.pubDate;
    if (!url || !title || !dateStr) return null;

    const rawDescription = item['media:group']?.['media:description'];
    const description = Array.isArray(rawDescription) ? rawDescription[0] : rawDescription;

    const channelId = item.__channelId ?? '';
    return {
      mediaType: 'VIDEO',
      url,
      title,
      summary: description?.trim() || undefined,
      publishedAt: new Date(dateStr),
      lang: item.__lang,
      sourceName: item.__feed?.title ?? item.author ?? 'YouTube channel',
      sourceDomain: channelId ? `youtube.com/channel/${channelId}` : 'youtube.com',
      raw: { videoId: item.id, author: item.author },
    } satisfies NormalizedEntry;
  },
};
