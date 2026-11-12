/**
 * Classification backfill: assigns an editorial section (`EventCategory`)
 * to the events that do not have one yet, through the Mastra agent `classifyCategory` (Claude,
 * Haiku tier — short title+summary prompt, minimal cost).
 * Usage: `classify:categories [limit] [--today | --since=YYYY-MM-DD]`.
 * Requires ANTHROPIC_API_KEY in .env.
 *
 * (New events are classified directly by claim extraction;
 * this script only backfills the events already in the database.)
 */
import { classifyCategory, flushTracing } from '@ligne-claire/agents';
import { getPrisma, type EventCategory } from '@ligne-claire/db';
import { describeBackfill, parseBackfillArgs } from './backfill-args.js';

async function main() {
  if (!process.env.ANTHROPIC_API_KEY) {
    console.error(
      'ANTHROPIC_API_KEY missing from .env — add it before running the classification.',
    );
    process.exit(1);
  }

  const prisma = getPrisma();
  const args = parseBackfillArgs();
  const { limit, since } = args;

  const todo = await prisma.event.findMany({
    where: { category: null, ...(since ? { firstPublishedAt: { gte: since } } : {}) },
    orderBy: { firstPublishedAt: 'desc' },
    ...(limit ? { take: limit } : {}),
  });

  console.log(
    `${todo.length} event(s) without a section (${describeBackfill(args)}); classifying…`,
  );
  let done = 0;

  for (const event of todo) {
    try {
      const category = await classifyCategory({ title: event.title, summary: event.summary });
      if (category) {
        await prisma.event.update({
          where: { id: event.id },
          data: { category: category as EventCategory },
        });
        done += 1;
        console.log(`  ✓ ${event.title.slice(0, 55)} → ${category}`);
      } else {
        console.log(`  · ${event.title.slice(0, 55)} → (undetermined)`);
      }
    } catch (err) {
      console.error(
        `  ✗ ${event.title.slice(0, 55)}: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  console.log(`Done: ${done} event(s) classified.`);
  await prisma.$disconnect();
}

// Flush the LLM traces (Langfuse) before the script exits.
main()
  .then(() => flushTracing())
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
