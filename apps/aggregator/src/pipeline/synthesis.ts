import { synthesizeEvent } from '@ligne-claire/agents';
import type { PrismaClient } from '@ligne-claire/db';

/** Synthesis enabled when an LLM key is present and not disabled (`SYNTHESIS=false`). */
export function isSynthesisEnabled(): boolean {
  if (process.env.SYNTHESIS === 'false') return false;
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

/**
 * Max coverages sent to the synthesis: the first one (the PRIMARY, oldest) plus the
 * most recent ones. Beyond that, extra reposts add tokens, not information.
 */
export const SYNTHESIS_MAX_COVERAGES = 8;

/** Keeps the first coverage and the most recent ones, in chronological order. */
export function selectCoveragesForSynthesis<T>(coverages: T[], max = SYNTHESIS_MAX_COVERAGES): T[] {
  if (coverages.length <= max) return coverages;
  return [coverages[0]!, ...coverages.slice(coverages.length - (max - 1))];
}

/**
 * Synthesizes an event from its coverages (BR-006) — only if ≥2.
 * Updates the canonical title + aggregated summary + key facts. Returns true if done.
 */
export async function synthesizeEventById(prisma: PrismaClient, eventId: string): Promise<boolean> {
  const coverages = await prisma.eventSource.findMany({
    where: { eventId },
    include: { source: true },
    orderBy: { publishedAt: 'asc' },
  });
  if (coverages.length < 2) return false;

  const synthesis = await synthesizeEvent(
    selectCoveragesForSynthesis(coverages).map((coverage) => ({
      sourceName: coverage.source.name,
      title: coverage.title,
      summary: coverage.summary,
    })),
  );

  await prisma.event.update({
    where: { id: eventId },
    data: {
      title: synthesis.title || undefined,
      summary: synthesis.summary || null,
      keyFacts: synthesis.keyFacts,
    },
  });
  return true;
}
