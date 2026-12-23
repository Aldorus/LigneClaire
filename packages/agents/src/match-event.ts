import { Agent } from '@mastra/core/agent';
import { z } from 'zod';
import { traceOptions } from './observability.js';
import { tierModel, tierProviderOptions } from './model.js';

/**
 * "Same event" matching judge agent (BR-002).
 *
 * Decides whether a new story describes the same event as one of the candidates
 * (preselected by the pipeline within a time window). Approach chosen until
 * embeddings are available (Anthropic does not provide embeddings).
 */

export interface MatchCandidate {
  id: string;
  title: string;
  summary?: string | null;
}

export interface MatchEventInput {
  title: string;
  summary?: string | null;
  lang?: string | null;
  candidates: MatchCandidate[];
}

const outputSchema = z.object({
  matchId: z
    .string()
    .nullable()
    .describe('id of the candidate describing the SAME event, or null if none'),
  reason: z.string().optional(),
});

export const matchAgent = new Agent({
  id: 'event-matcher',
  name: 'event-matcher',
  instructions: `You deduplicate news stories. You are given a NEW story and a list of
CANDIDATES (already known events, each with an id). Determine whether the new story describes
the SAME EVENT as a candidate: same specific fact / incident / announcement / decision — even if
the angle, the source or the language differ, and even if one is a summary or a repost of
the other.

- If so: return that candidate's \`id\` in matchId.
- Otherwise: matchId = null.

Group reposts and updates of the same story GENEROUSLY. But NEVER group distinct events
that only share a theme, a place or a person (e.g. two different earthquakes, two different
games, two different announcements by the same actor).
Return exactly one of the provided ids, or null.`,
  model: tierModel('match'),
});

/** Returns the id of the candidate matching the same event, or null. */
export async function matchEvent(input: MatchEventInput): Promise<{ matchId: string | null }> {
  if (input.candidates.length === 0) return { matchId: null };

  const candidatesBlock = input.candidates
    .map(
      (c, i) =>
        `${i + 1}. id=${c.id}\n   Title: ${c.title}${c.summary ? `\n   Summary: ${c.summary}` : ''}`,
    )
    .join('\n');

  const prompt = [
    'NEW STORY',
    `Title: ${input.title}`,
    input.summary ? `Summary: ${input.summary}` : null,
    `Language: ${input.lang ?? 'unknown'}`,
    '',
    'CANDIDATES',
    candidatesBlock,
  ]
    .filter(Boolean)
    .join('\n');

  const result = await matchAgent.generate(prompt, {
    ...traceOptions('event-matcher'),
    structuredOutput: { schema: outputSchema },
    providerOptions: tierProviderOptions('match'),
  });

  const matchId = result.object?.matchId ?? null;
  // Anti-hallucination guard: the id must be one of the candidates.
  if (matchId && !input.candidates.some((c) => c.id === matchId)) {
    return { matchId: null };
  }
  return { matchId };
}
