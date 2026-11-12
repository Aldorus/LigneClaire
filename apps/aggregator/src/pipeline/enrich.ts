import { extractPlaces } from '@ligne-claire/agents';
import type { PrismaClient } from '@ligne-claire/db';

/**
 * "Places" enrichment — minimal pipeline step (Aggregator spec §3.5).
 * BR-003: title + places extraction is the minimal enrichment applied to
 * ALL events (the "full" LLM enrichment stays gated by coverage).
 */

export interface EnrichableEvent {
  id: string;
  title: string;
  summary: string | null;
  lang: string;
}

/** Extracts an event's places through the agent and writes them. Returns their count. */
export async function enrichEventPlaces(
  prisma: PrismaClient,
  event: EnrichableEvent,
): Promise<number> {
  const places = await extractPlaces({
    title: event.title,
    summary: event.summary,
    lang: event.lang,
  });
  await prisma.event.update({
    where: { id: event.id },
    data: { places },
  });
  return places.length;
}
