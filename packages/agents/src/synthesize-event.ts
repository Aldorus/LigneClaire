import { Agent } from '@mastra/core/agent';
import { z } from 'zod';
import { traceOptions } from './observability.js';
import { tierModel, tierProviderOptions } from './model.js';

/**
 * Event synthesis agent (BR-006). From the coverages of a single event
 * (≥2 sources), produces a neutral canonical title, an aggregated "key
 * takeaways" summary, and key facts.
 */

const outputSchema = z.object({
  title: z.string().describe('Neutral canonical title of the event'),
  summary: z.string().describe('Aggregated summary (3-5 sentences) synthesizing the sources'),
  keyFacts: z.array(z.string()).describe('Key facts (short, factual bullet points)'),
});

export type EventSynthesis = z.infer<typeof outputSchema>;

export interface CoverageInput {
  sourceName: string;
  title: string;
  summary?: string | null;
}

export const synthAgent = new Agent({
  id: 'event-synthesizer',
  name: 'event-synthesizer',
  instructions: `You synthesize a news EVENT from SEVERAL coverages (each from a
different source). Produce:
- a NEUTRAL, factual canonical title (no media name, no clickbait);
- an aggregated summary of 3 to 5 sentences: the key takeaways, combining what each
  source contributes (without repeating yourself);
- key facts (short, verifiable, non-redundant bullet points).

Stay STRICTLY factual and faithful to the coverages — make nothing up, do not add
information that is not there. Write in the dominant language of the coverages.`,
  model: tierModel('synth'),
});

/** Synthesizes an event from its coverages. */
export async function synthesizeEvent(coverages: CoverageInput[]): Promise<EventSynthesis> {
  const block = coverages
    .map((c, i) => `${i + 1}. [${c.sourceName}] ${c.title}${c.summary ? `\n   ${c.summary}` : ''}`)
    .join('\n');

  const result = await synthAgent.generate(`COVERAGES\n${block}`, {
    ...traceOptions('event-synthesizer'),
    structuredOutput: { schema: outputSchema },
    providerOptions: tierProviderOptions('synth'),
  });
  return result.object ?? { title: coverages[0]?.title ?? '', summary: '', keyFacts: [] };
}
