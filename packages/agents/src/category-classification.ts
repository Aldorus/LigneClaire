import { Agent } from '@mastra/core/agent';
import { z } from 'zod';
import { EVENT_CATEGORIES, type EventCategory } from '@ligne-claire/domain';
import { traceOptions } from './observability.js';
import { tierModel, tierProviderOptions } from './model.js';

/**
 * Classifies an event into ONE editorial section (`EventCategory`).
 *
 * Main use: backfill of existing events (without a category). New events are
 * classified directly by the claim extraction agent. Short prompt
 * (title + summary) → "extract" tier (Haiku) for minimal cost.
 */

const outputSchema = z.object({
  category: z.enum(EVENT_CATEGORIES as unknown as [string, ...string[]]),
});

export interface CategoryInput {
  title: string;
  summary?: string | null;
}

export const categoryAgent = new Agent({
  id: 'category-classifier',
  name: 'category-classifier',
  instructions: `You classify a news event into ONE single editorial section, among:
- INTERNATIONAL: news outside Canada, diplomacy, conflicts, international organizations;
- POLITIQUE: Canadian politics (federal, provincial, municipal), elections, government, institutions, parties;
- ECONOMIE: business, markets, jobs, public finances, trade;
- SOCIETE: local news, justice, education, social issues, religion, migration, everyday life;
- SCIENCES_TECH: science, technology, space, digital, AI;
- CULTURE: arts, literature, music, cinema, media, entertainment, celebrities;
- SPORTS: sport in all its forms;
- SANTE: medicine, public health, epidemics, environment, climate.

Answer with the section most representative of the main fact. When torn between two,
pick the one of the dominant topic.`,
  model: tierModel('extract'),
});

/** Returns an event's section (or null if the classification fails). */
export async function classifyCategory(input: CategoryInput): Promise<EventCategory | null> {
  const prompt = [`Title: ${input.title}`, input.summary ? `Summary: ${input.summary}` : null]
    .filter(Boolean)
    .join('\n');
  const result = await categoryAgent.generate(prompt, {
    ...traceOptions('category-classifier'),
    structuredOutput: { schema: outputSchema },
    providerOptions: tierProviderOptions('extract'),
  });
  return (result.object?.category as EventCategory | undefined) ?? null;
}
