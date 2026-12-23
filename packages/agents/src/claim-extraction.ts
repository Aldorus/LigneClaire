import { Agent } from '@mastra/core/agent';
import { z } from 'zod';
import { articleSignalsSchema, EVENT_CATEGORIES, type ArticleSignals } from '@ligne-claire/domain';
import { traceOptions } from './observability.js';
import { tierModel, tierProviderOptions } from './model.js';

/**
 * Agent that splits an item into "claims" (BR-005).
 *
 * Semantically analyses a news item and extracts 1..N distinct events from it:
 * a focused article → 1; a press review / "today's news" video / live blog →
 * several. Each claim carries a normalized neutral title, a short summary, the
 * entities and the places (with coordinates).
 */

const placeSchema = z.object({
  name: z.string(),
  granularity: z.enum(['COUNTRY', 'REGION', 'CITY']),
  lat: z.number().describe('Decimal WGS84 latitude of the approximate center'),
  lng: z.number().describe('Decimal WGS84 longitude of the approximate center'),
});

const claimSchema = z.object({
  title: z.string().describe('Neutral, normalized title of the event, without any media name'),
  summary: z.string().describe('Short factual summary (1-2 sentences)'),
  category: z
    .enum(EVENT_CATEGORIES as unknown as [string, ...string[]])
    .optional()
    .describe('Main editorial section of the event (only one)'),
  entities: z.array(z.string()).describe('Key people / organizations / places'),
  places: z.array(placeSchema).describe('Geographic places of this event'),
});

/** Article signals (BR-012/013), described for the model — shared with `assessArticle`. */
export const signalsSchema = articleSignalsSchema.extend({
  sensationalism: articleSignalsSchema.shape.sensationalism.describe(
    '0 = neutral, informative headline, 1 = sensationalist headline (superlatives, suspense, emotion, clickbait)',
  ),
  attribution: articleSignalsSchema.shape.attribution.describe(
    '0 = unsourced claims, 1 = facts tied to named sources (people, institutions, documents)',
  ),
  factuality: articleSignalsSchema.shape.factuality.describe(
    '0 = opinion / commentary piece, 1 = purely factual report',
  ),
  aiDisclosure: articleSignalsSchema.shape.aiDisclosure.describe(
    'true ONLY if the text explicitly mentions that AI was used to produce it (e.g. "written with the help of AI"). Never guess from the style.',
  ),
});

const outputSchema = z.object({ claims: z.array(claimSchema), signals: signalsSchema });

/** Signal assessment guidance — shared with `assessArticle` (same grid). */
export const SIGNALS_GUIDANCE = `based on the provided title and excerpt only:
- sensationalism: is the headline neutral (0) … very sensationalist (1);
- attribution: are the facts tied to named sources (0 unsourced … 1 sourced);
- factuality: factual report (1) or opinion / commentary (0);
- aiDisclosure: true only if the text explicitly DECLARES that AI was used. Never guess
  from the style: without an explicit mention, false.
Be measured: a short, neutral excerpt with no cited source gets a medium attribution, not zero.`;

export type ExtractedClaim = z.infer<typeof claimSchema>;

export interface ClaimExtraction {
  claims: ExtractedClaim[];
  /** Article signals (BR-012/013), assessed on the provided excerpt. */
  signals: ArticleSignals | null;
}

export interface ClaimExtractionInput {
  title: string;
  summary?: string | null;
  lang?: string | null;
  mediaType?: string;
}

export const claimAgent = new Agent({
  id: 'claim-extractor',
  name: 'claim-extractor',
  instructions: `You analyse a news item (potentially in any language) and extract the
distinct EVENTS it reports.

- An article/video focused on ONE topic → 1 event.
- A press review, a newscast / "today's news" video, a live blog, a digest covering
  SEVERAL topics → one event per distinct topic (2, 3, 10…).
- A pure editorial/opinion piece with no reported fact → empty list.

For each event:
- a NEUTRAL, normalized title (the fact itself, without the media name, no clickbait);
- a short factual summary (1-2 sentences);
- ONE editorial section (category) among: INTERNATIONAL (news outside Canada / diplomacy / conflicts),
  POLITIQUE (Canadian politics: federal, provincial, municipal — elections, government, institutions), ECONOMIE (business, markets, jobs, finance),
  SOCIETE (local news, justice, education, social issues, religion, migration), SCIENCES_TECH (science, technology,
  space, digital), CULTURE (arts, media, entertainment, celebrities), SPORTS, SANTE (medicine, public health,
  environment/climate). Pick the most representative one;
- the key entities (people, organizations, places);
- the real geographic places with approximate coordinates (WGS84). Empty if none.

Write the title and summary in the same language as the item.
Do not make up events that are not in the text. Group at the level of the real EVENT
(the same fact spread over several sentences = a single event).

Also assess the ITEM itself (signals), ${SIGNALS_GUIDANCE}`,
  model: tierModel('extract'),
});

/**
 * Splits an item into claims (events) and assesses its reliability signals.
 * Caller fallback: 1 claim = the raw item, without signals.
 */
export async function extractClaims(input: ClaimExtractionInput): Promise<ClaimExtraction> {
  const prompt = [
    `Type: ${input.mediaType ?? 'ARTICLE'}`,
    `Title: ${input.title}`,
    input.summary ? `Summary/description: ${input.summary}` : null,
    `Language: ${input.lang ?? 'unknown'}`,
  ]
    .filter(Boolean)
    .join('\n');

  const result = await claimAgent.generate(prompt, {
    ...traceOptions('claim-extractor'),
    structuredOutput: { schema: outputSchema },
    providerOptions: tierProviderOptions('extract'),
  });
  return { claims: result.object?.claims ?? [], signals: result.object?.signals ?? null };
}
