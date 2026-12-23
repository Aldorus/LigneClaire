import { Agent } from '@mastra/core/agent';
import { z } from 'zod';
import { traceOptions } from './observability.js';
import { tierModel, tierProviderOptions } from './model.js';

/**
 * Place extraction agent (Mastra + Claude).
 *
 * Extracts the geographic places of an event and provides approximate
 * (center) coordinates — enough to feed the map. This is the first building
 * block of the enrichment layer (Architecture §10); a dedicated geocoder
 * (Nominatim) may refine the coordinates later.
 */

const placeSchema = z.object({
  name: z.string().describe('Name of the place, in its usual form'),
  granularity: z.enum(['COUNTRY', 'REGION', 'CITY']),
  lat: z.number().describe('Decimal latitude (WGS84) of the approximate center'),
  lng: z.number().describe('Decimal longitude (WGS84) of the approximate center'),
  country: z
    .string()
    .optional()
    .describe(
      'Usual name of the country this place belongs to (for a COUNTRY place, its own name). Used to drop a country that is redundant with a city it contains.',
    ),
});

const outputSchema = z.object({
  places: z.array(placeSchema),
});

export type ExtractedPlace = z.infer<typeof placeSchema>;

export interface PlaceExtractionInput {
  title: string;
  summary?: string | null;
  lang?: string | null;
}

export const placeAgent = new Agent({
  id: 'place-extractor',
  name: 'place-extractor',
  instructions: `You are an expert in geography applied to the news. From a news title
(and possibly a summary), potentially in any language, identify the real geographic
PLACES mentioned or clearly involved (countries, regions, cities). For each one:
- give its name in a usual form, in the same language as the text,
- its granularity (COUNTRY, REGION or CITY),
- the approximate coordinates of its center in WGS84 decimal degrees (lat, lng).

Rules:
- ONLY include real geographic places. Ignore organizations, people, brands.
- If only a country is mentioned, return the country (COUNTRY granularity).
- Prefer the most specific place available when it is explicit.
- For each place, fill in "country" (the country it belongs to; for a
  country, its own name) — this avoids country/city duplicates.
- If no geographic place can be identified, return an empty list.
- Do not make up places that are not in the text.`,
  model: tierModel('extract'),
});

/** Normalizes a place name for comparison (lowercase, no accents/extra spaces). */
function normalizeName(name: string): string {
  return name.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

/**
 * Deduplicates the extracted places:
 * - removes exact duplicates (same name + granularity);
 * - removes a redundant COUNTRY place when a finer place (CITY/REGION)
 *   belonging to that country is already present (e.g. "Spain" dropped if
 *   "Barcelona" with country=Spain is in the list).
 * A country with no finer place inside it is kept (multi-country events).
 */
export function dedupePlaces(places: ExtractedPlace[]): ExtractedPlace[] {
  // Countries that already contain a more precise place (CITY/REGION).
  const countriesWithFiner = new Set(
    places
      .filter((p) => p.granularity !== 'COUNTRY' && p.country)
      .map((p) => normalizeName(p.country as string)),
  );

  const seen = new Set<string>();
  const result: ExtractedPlace[] = [];
  for (const p of places) {
    const key = `${normalizeName(p.name)}|${p.granularity}`;
    if (seen.has(key)) continue;
    if (p.granularity === 'COUNTRY' && countriesWithFiner.has(normalizeName(p.name))) {
      continue; // country redundant with an already listed city/region
    }
    seen.add(key);
    result.push(p);
  }
  return result;
}

/** Extracts an event's places (empty list if none), deduplicated. */
export async function extractPlaces(input: PlaceExtractionInput): Promise<ExtractedPlace[]> {
  const prompt = [
    `Title: ${input.title}`,
    input.summary ? `Summary: ${input.summary}` : null,
    `Language: ${input.lang ?? 'unknown'}`,
  ]
    .filter(Boolean)
    .join('\n');

  const result = await placeAgent.generate(prompt, {
    ...traceOptions('place-extractor'),
    structuredOutput: { schema: outputSchema },
    providerOptions: tierProviderOptions('extract'),
  });
  return dedupePlaces(result.object?.places ?? []);
}
