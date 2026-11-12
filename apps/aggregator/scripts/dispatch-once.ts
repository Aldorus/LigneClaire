/**
 * Runs ONE dispatcher tick (due fluxes), on demand, without leaving a
 * server running. Useful to ingest a controlled batch.
 *
 * Usage: `pnpm --filter @ligne-claire/aggregator dispatch:once [maxPerTick] [concurrency]`
 * Default: 5 fluxes, concurrency 2.
 */
import { flushTracing } from '@ligne-claire/agents';
import { getPrisma } from '@ligne-claire/db';
import { dispatchTick } from '../src/dispatcher.js';

async function main() {
  const maxPerTick = Number(process.argv[2] ?? 5);
  const concurrency = Number(process.argv[3] ?? 2);
  console.log(`Dispatcher tick: max ${maxPerTick} flux(es), concurrency ${concurrency}…`);
  const n = await dispatchTick({ maxPerTick, concurrency });
  console.log(`${n} flux(es) run.`);
  await getPrisma().$disconnect();
}

// Flush the LLM traces (Langfuse) before the script exits.
main()
  .then(() => flushTracing())
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
