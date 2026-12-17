import type { FluxKind, MediaType } from '@ligne-claire/domain';

/**
 * Cap on the items returned by a `fetch` (the most recent ones). Prevents a feed
 * with a large archive (podcasts in particular) from flooding the database on the first pass.
 */
export const MAX_ITEMS_PER_FETCH = 60;

/**
 * Sorts a list of items by descending date and keeps only the `limit`
 * most recent ones. `dateOf` extracts an item's date (string/Date/undefined).
 */
export function takeRecent<T>(
  items: T[],
  dateOf: (item: T) => string | Date | undefined | null,
  limit = MAX_ITEMS_PER_FETCH,
): T[] {
  const ts = (item: T): number => {
    const date = dateOf(item);
    if (!date) return 0;
    const time = new Date(date).getTime();
    return Number.isNaN(time) ? 0 : time;
  };
  return [...items].sort((itemA, itemB) => ts(itemB) - ts(itemA)).slice(0, limit);
}

/** Raw entry as returned by a source (RSS item, GDELT result…). */
export type RawEntry = Record<string, unknown>;

/** Entry normalized to the common fields (before matching/dedup). */
export interface NormalizedEntry {
  mediaType: MediaType;
  url: string;
  title: string;
  summary?: string;
  publishedAt: Date;
  lang?: string;
  /** Display name of the source covering this entry. */
  sourceName: string;
  /** Canonical domain of the source (source resolution / dedup). */
  sourceDomain: string;
  /** Raw payload kept on the coverage (`EventSource.raw`). */
  raw: Record<string, unknown>;
}

/**
 * True for an absolute http(s) URL. Feed links are third-party input rendered as
 * `href` by the frontends: anything else (`javascript:`, `data:`…) must never be stored.
 */
export function isHttpUrl(value: string): boolean {
  try {
    const { protocol } = new URL(value);
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Common interface of all connectors (one implementation per `kind`).
 * See "Aggregator spec" §4.
 */
export interface FluxConnector<Config = unknown> {
  kind: FluxKind;
  /** Validates/parses a flux's `config` on creation and on run. */
  validateConfig(config: unknown): Config;
  /** Incremental fetch (since `since` if provided). */
  fetch(config: Config, since?: Date): Promise<RawEntry[]>;
  /** Maps a raw entry to the common fields (null = to skip). */
  normalize(entry: RawEntry): NormalizedEntry | null;
}
