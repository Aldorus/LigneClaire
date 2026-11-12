/**
 * Article signals backfill (BR-012/013): assesses the coverages ingested before
 * claim extraction produced the signals (`EventSource.signals` NULL), through
 * the `assessArticle` agent (Haiku tier, title + excerpt), then recomputes the
 * newsroom scores (BR-011). One LLM call per distinct article (source × URL): the coverages
 * of the same article split into several events get the same signals.
 *
 * Usage: `score:articles [limit] [--today | --since=YYYY-MM-DD] [--yes]`.
 * Without `--yes`: only prints the number of articles to assess (no LLM call).
 * Requires ANTHROPIC_API_KEY in .env.
 */
import { assessArticle, flushTracing, withTraceContext } from '@ligne-claire/agents';
import { getPrisma, Prisma } from '@ligne-claire/db';
import { recomputeSourceScores } from '../src/pipeline/reliability.js';
import { describeBackfill, parseBackfillArgs } from './backfill-args.js';

async function main() {
  const prisma = getPrisma();
  const args = parseBackfillArgs();
  const { limit, since } = args;
  const confirmed = process.argv.includes('--yes');

  const where: Prisma.EventSourceWhereInput = {
    signals: { equals: Prisma.DbNull },
    ...(since ? { publishedAt: { gte: since } } : {}),
  };
  const todo = await prisma.eventSource.findMany({
    where,
    distinct: ['sourceId', 'url'],
    orderBy: { publishedAt: 'desc' },
    select: {
      sourceId: true,
      url: true,
      title: true,
      summary: true,
      mediaType: true,
      event: { select: { lang: true } },
    },
    ...(limit ? { take: limit } : {}),
  });

  console.log(`${todo.length} article(s) without signals (${describeBackfill(args)}).`);
  if (!confirmed) {
    console.log('Preview only: run again with --yes to assess (1 LLM call per article).');
    await prisma.$disconnect();
    return;
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    console.error('ANTHROPIC_API_KEY missing from .env — add it before running the assessment.');
    process.exit(1);
  }

  let done = 0;
  for (const item of todo) {
    try {
      const signals = await assessArticle({
        title: item.title,
        summary: item.summary,
        lang: item.event.lang,
        mediaType: item.mediaType,
      });
      if (!signals) {
        console.log(`  · ${item.title.slice(0, 55)} → (undetermined)`);
        continue;
      }
      await prisma.eventSource.updateMany({
        where: { ...where, sourceId: item.sourceId, url: item.url },
        data: { signals },
      });
      done += 1;
      if (done % 10 === 0 || done === todo.length) console.log(`  ${done}/${todo.length}`);
    } catch (err) {
      console.error(
        `  ✗ ${item.title.slice(0, 55)}: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  const rated = await recomputeSourceScores(prisma);
  console.log(`Done: ${done} article(s) assessed; ${rated} newsroom(s) scored.`);
  await prisma.$disconnect();
}

// Flush the LLM traces (Langfuse) before the script exits.
withTraceContext({ script: 'score-articles' }, main)
  .then(() => flushTracing())
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
