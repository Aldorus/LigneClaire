/**
 * Synthesis backfill (BR-006): synthesizes every event with ≥2 coverages.
 * Usage: `pnpm --filter @ligne-claire/aggregator synth:events`. Requires ANTHROPIC_API_KEY.
 */
import { flushTracing } from '@ligne-claire/agents';
import { getPrisma } from '@ligne-claire/db';
import { synthesizeEventById } from '../src/pipeline/synthesis.js';

async function main() {
  const prisma = getPrisma();
  const groups = await prisma.eventSource.groupBy({
    by: ['eventId'],
    _count: { eventId: true },
    having: { eventId: { _count: { gte: 2 } } },
  });
  const ids = groups.map((g) => g.eventId);
  console.log(`${ids.length} multi-source event(s) to synthesize…`);

  let done = 0;
  for (const id of ids) {
    try {
      await synthesizeEventById(prisma, id);
      done += 1;
      if (done % 10 === 0 || done === ids.length) console.log(`  ${done}/${ids.length}`);
    } catch (err) {
      console.error(`  ✗ ${id}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  console.log(`Done: ${done} synthesized.`);
  await prisma.$disconnect();
}

// Flush the LLM traces (Langfuse) before the script exits.
main()
  .then(() => flushTracing())
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
