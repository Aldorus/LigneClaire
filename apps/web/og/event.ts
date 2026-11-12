import { isEventId, type EventSummary } from './meta.js';

/**
 * Reads an event from the public `core` API (public `mediaItem` query), for
 * the share tags and the OG image. Short timeout: if slow or failing,
 * the caller falls back to the site metadata (never a broken page).
 */

export interface OgEvent extends EventSummary {
  coverageCount: number;
  places: string[];
}

const QUERY = `query OgEvent($id: ID!) {
  mediaItem(id: $id) { id title summary publishedAt coverageCount places { name } }
}`;

/** `core` GraphQL URL on the server side (Vercel variables, read at runtime). */
export function coreUrl(): string | null {
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process
    ?.env;
  return env?.CORE_URL ?? env?.VITE_CORE_URL ?? null;
}

export async function fetchOgEvent(id: string, timeoutMs = 1500): Promise<OgEvent | null> {
  const url = coreUrl();
  if (!url || !isEventId(id)) return null;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ query: QUERY, variables: { id } }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      data?: {
        mediaItem?: {
          id: string;
          title: string;
          summary: string | null;
          publishedAt: string;
          coverageCount: number;
          places: { name: string }[];
        } | null;
      };
    };
    const item = json.data?.mediaItem;
    if (!item) return null;
    return {
      id: item.id,
      title: item.title,
      summary: item.summary,
      publishedAt: item.publishedAt,
      coverageCount: item.coverageCount,
      places: item.places.map((p) => p.name),
    };
  } catch {
    return null;
  }
}
