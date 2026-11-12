/**
 * Recomputes the reliability score of every newsroom (BR-011), without LLM.
 * Run it after a configuration change outside the admin, or for existing data.
 *
 * Usage: `pnpm --filter @ligne-claire/aggregator score:sources`
 */
import { getPrisma } from '@ligne-claire/db';
import { recomputeSourceScores } from '../src/pipeline/reliability.js';

async function main() {
  const prisma = getPrisma();
  const total = await prisma.source.count();
  const rated = await recomputeSourceScores(prisma);
  console.log(`[score:sources] ${rated}/${total} newsroom(s) scored.`);
  await prisma.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
