/**
 * Runs a flux once, directly (without an Inngest dev server), to index
 * on demand. Usage: `ingest:once [fluxId]` (default: the seeded AFP flux).
 */
import { flushTracing } from '@ligne-claire/agents';
import { getPrisma } from '@ligne-claire/db';
import { runFlux } from '../src/pipeline/run-flux.js';

async function main() {
  const prisma = getPrisma();
  const arg = process.argv[2];
  const flux = arg
    ? await prisma.flux.findUnique({ where: { id: arg } })
    : await prisma.flux.findFirst({ where: { name: 'AFP — Google News (FR)' } });

  if (!flux) {
    console.error(
      arg
        ? `Flux not found: ${arg}`
        : 'No seeded flux. Run `pnpm --filter @ligne-claire/aggregator seed` first.',
    );
    process.exit(1);
  }

  console.log(`Running flux "${flux.name}" (${flux.id})…`);
  const run = await runFlux(flux.id, 'MANUAL');
  console.log('Run:', {
    status: run.status,
    fetched: run.fetchedCount,
    eventsCreated: run.eventsCreated,
    eventsUpdated: run.eventsUpdated,
    error: run.error,
  });

  await prisma.$disconnect();
}

// Flush the LLM traces (Langfuse) before the script exits.
main()
  .then(() => flushTracing())
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
