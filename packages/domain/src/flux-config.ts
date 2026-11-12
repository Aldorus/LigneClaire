/**
 * `Flux` configuration schemas, one per `kind` (Zod validation).
 *
 * Shared between the `aggregator` (validation on creation + on run) and the `admin`
 * (`config` forms depending on the `kind`). See "Admin frontend spec" §4.2.
 * MVP scope: RSS, GDELT, YOUTUBE, PODCAST_RSS.
 */
import { z } from 'zod';

/** RSS: a feed URL + an optional start bound (ISO). */
export const rssConfigSchema = z.object({
  url: z.string().url(),
  /** Only consider items published from this date (ISO 8601). */
  since: z.string().datetime().optional(),
  /** Default language of this flux's items (BCP-47, e.g. "fr") when not detected. */
  lang: z.string().optional(),
});
export type RssConfig = z.infer<typeof rssConfigSchema>;

/** GDELT: an event query. */
export const gdeltConfigSchema = z.object({
  query: z.string().min(1),
  since: z.string().datetime().optional(),
});
export type GdeltConfig = z.infer<typeof gdeltConfigSchema>;

/** YouTube: a channel (uploads) + optional params. */
export const youtubeConfigSchema = z.object({
  channelId: z.string().min(1),
  since: z.string().datetime().optional(),
  /** Default language of the videos (BCP-47, e.g. "fr"). */
  lang: z.string().optional(),
});
export type YoutubeConfig = z.infer<typeof youtubeConfigSchema>;

/** Podcast: a podcast RSS feed URL. */
export const podcastRssConfigSchema = z.object({
  url: z.string().url(),
  since: z.string().datetime().optional(),
  /** Default language of the episodes (BCP-47, e.g. "fr"). */
  lang: z.string().optional(),
});
export type PodcastRssConfig = z.infer<typeof podcastRssConfigSchema>;

/** Schema registry per `kind` (non-MVP kinds stay permissive). */
export const fluxConfigSchemas = {
  RSS: rssConfigSchema,
  GDELT: gdeltConfigSchema,
  YOUTUBE: youtubeConfigSchema,
  PODCAST_RSS: podcastRssConfigSchema,
  API: z.record(z.string(), z.unknown()),
  HTML_SCRAPE: z.record(z.string(), z.unknown()),
} as const;
