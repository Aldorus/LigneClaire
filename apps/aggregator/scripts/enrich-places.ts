/**
 * Enrichment backfill: geolocates the events that have no places yet,
 * through the Mastra agent `extractPlaces` (Claude), and writes `event.places`.
 * Usage: `enrich:places [limit] [--today | --since=YYYY-MM-DD]`.
 * Requires ANTHROPIC_API_KEY in .env.
 *
 * (In production, this enrichment will become an Inngest workflow triggered
 * by `event.created`/`updated`, gated by BR-003.)
 */
import { flushTracing } from '@ligne-claire/agents';
import { getPrisma } from '@ligne-claire/db';
import { enrichEventPlaces } from '../src/pipeline/enrich.js';
import { describeBackfill, parseBackfillArgs } from './backfill-args.js';

async function main() {
  if (!process.env.ANTHROPIC_API_KEY) {
    console.error('ANTHROPIC_API_KEY missing from .env — add it before running the enrichment.');
    process.exit(1);
  }

  const prisma = getPrisma();
  const args = parseBackfillArgs();
  const { limit, since } = args;

  const events = await prisma.event.findMany({
    where: since ? { firstPublishedAt: { gte: since } } : undefined,
    orderBy: { firstPublishedAt: 'desc' },
  });
  const todo = events.filter(
    (e) => !Array.isArray(e.places) || (e.places as unknown[]).length === 0,
  );
  const slice = limit ? todo.slice(0, limit) : todo;

  console.log(
    `${todo.length} event(s) without places (${describeBackfill(args)}); processing ${slice.length}…`,
  );
  let enriched = 0;
  let withPlaces = 0;

  for (const event of slice) {
    try {
      const count = await enrichEventPlaces(prisma, {
        id: event.id,
        title: event.title,
        summary: event.summary,
        lang: event.lang,
      });
      enriched += 1;
      if (count > 0) withPlaces += 1;
      console.log(`  ✓ ${event.title.slice(0, 55)} → ${count} place(s)`);
    } catch (err) {
      console.error(
        `  ✗ ${event.title.slice(0, 55)}: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  console.log(`Done: ${enriched} enriched, ${withPlaces} with at least one place.`);
  await prisma.$disconnect();
}

// Flush the LLM traces (Langfuse) before the script exits.
main()
  .then(() => flushTracing())
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
