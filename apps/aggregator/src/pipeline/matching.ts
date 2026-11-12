import { matchEvent } from '@ligne-claire/agents';
import type { Event, PrismaClient } from '@ligne-claire/db';

/**
 * "Same event" matching (BR-002) — preselection + LLM judge.
 *
 * 1. Candidates = events of the time window sharing title tokens.
 * 2. The LLM judge (`matchEvent`) decides among the top candidates.
 * The LLM call only happens if there are candidates with overlapping tokens.
 */

/** Matching window (BR-002): 7 days. */
export const MATCH_WINDOW_HOURS = 168;
const CANDIDATE_LIMIT = 6;
const MAX_WINDOW_EVENTS = 200;

/** Enabled when an LLM key is present and not disabled (`MATCH_ON_INGEST=false`). */
export function isEventMatchingEnabled(): boolean {
  if (process.env.MATCH_ON_INGEST === 'false') return false;
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

// Frequent FR/EN stop words, excluded from the token preselection.
const STOPWORDS = new Set([
  'dans',
  'pour',
  'avec',
  'sans',
  'sur',
  'les',
  'des',
  'une',
  'un',
  'le',
  'la',
  'de',
  'du',
  'au',
  'aux',
  'et',
  'ou',
  'que',
  'qui',
  'son',
  'ses',
  'leur',
  'plus',
  'the',
  'and',
  'for',
  'with',
  'from',
  'that',
  'this',
  'have',
  'over',
  'après',
  'avant',
  'contre',
  'entre',
  'vers',
]);

/** Significant tokens of a title (>= 4 letters, excluding stop words). */
export function significantTokens(title: string): Set<string> {
  return new Set(
    title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()
      .split(/\s+/)
      .filter((t) => t.length >= 4 && !STOPWORDS.has(t)),
  );
}

function overlap(a: Set<string>, b: Set<string>): number {
  let n = 0;
  for (const t of a) if (b.has(t)) n += 1;
  return n;
}

/**
 * Finds the existing `Event` describing the same event as the entry, or null.
 * Combines preselection (window + tokens) and the LLM judge's decision.
 */
export async function findMatchingEvent(
  prisma: PrismaClient,
  entry: { title: string; summary?: string | null; lang?: string | null; publishedAt: Date },
): Promise<Event | null> {
  const entryTokens = significantTokens(entry.title);
  if (entryTokens.size === 0) return null;

  const windowMs = MATCH_WINDOW_HOURS * 3600 * 1000;
  const windowEvents = await prisma.event.findMany({
    where: {
      firstPublishedAt: {
        gte: new Date(entry.publishedAt.getTime() - windowMs),
        lte: new Date(entry.publishedAt.getTime() + windowMs),
      },
    },
    orderBy: { firstPublishedAt: 'desc' },
    take: MAX_WINDOW_EVENTS,
  });

  const shortlist = windowEvents
    .map((event) => ({ event, score: overlap(entryTokens, significantTokens(event.title)) }))
    .filter((eventScore) => eventScore.score >= 1)
    .sort((eventScoreA, eventScoreB) => eventScoreB.score - eventScoreA.score)
    .slice(0, CANDIDATE_LIMIT);

  if (shortlist.length === 0) return null;

  const { matchId } = await matchEvent({
    title: entry.title,
    summary: entry.summary,
    lang: entry.lang,
    candidates: shortlist.map((shortListItem) => ({
      id: shortListItem.event.id,
      title: shortListItem.event.title,
      summary: shortListItem.event.summary,
    })),
  });

  if (!matchId) return null;
  return shortlist.find((shortListItem) => shortListItem.event.id === matchId)?.event ?? null;
}
