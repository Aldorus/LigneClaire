import type { FluxKind } from '@ligne-claire/domain';
import type { FluxConnector } from './types.js';
import { podcastConnector } from './podcast.js';
import { rssConnector } from './rss.js';
import { youtubeConnector } from './youtube.js';

export type { FluxConnector, NormalizedEntry, RawEntry } from './types.js';

/** Available connectors per `kind`. MVP scope: RSS + YOUTUBE + PODCAST_RSS (GDELT to come). */
const connectors: Partial<Record<FluxKind, FluxConnector>> = {
  RSS: rssConnector,
  YOUTUBE: youtubeConnector,
  PODCAST_RSS: podcastConnector,
};

export function getConnector(kind: FluxKind): FluxConnector {
  const connector = connectors[kind];
  if (!connector) {
    throw new Error(
      `No connector implemented for kind "${kind}" (MVP scope: RSS, YOUTUBE, PODCAST_RSS).`,
    );
  }
  return connector;
}
