/**
 * `aggregator` service — HTTP entry point (ops GraphQL server).
 * See "Aggregator spec" and "Technical architecture" §5.
 */
import { createServer } from 'node:http';
import { flushTracing } from '@ligne-claire/agents';
import { initTelemetry, onShutdown } from '@ligne-claire/telemetry';
import { getPrisma } from '@ligne-claire/db';
import { startDispatcher } from './dispatcher.js';
import { yoga } from './server.js';

initTelemetry('aggregator');
// Flush pending LLM traces (Langfuse) on service shutdown.
onShutdown(flushTracing);

const port = Number(process.env.AGGREGATOR_PORT ?? 4001);

/**
 * Resets the fluxes left stuck in `RUNNING` by an interrupted run
 * (crash / redeploy during ingestion). Since `FluxRun` is only written at the
 * end of a run, an interrupted run leaves the flux in RUNNING without a trace. At boot,
 * no run is actually in progress → they can safely be set back to IDLE.
 */
async function recoverStuckFluxes() {
  const { count } = await getPrisma().flux.updateMany({
    where: { status: 'RUNNING' },
    data: { status: 'IDLE', lastError: 'Run interrupted (service restart) — reset.' },
  });
  if (count > 0) {
    console.log(`[aggregator] ${count} flux(es) reset RUNNING → IDLE (orphaned runs).`);
  }
}

const server = createServer(yoga);
server.listen(port, () => {
  console.log(`[aggregator] GraphQL ready at http://localhost:${port}/graphql`);
  // Recover orphaned runs BEFORE (re)starting the dispatcher, so that it does not
  // skip a flux wrongly left in RUNNING.
  void recoverStuckFluxes()
    .catch((err) => console.error('[aggregator] recovering stuck fluxes failed:', err))
    .finally(() => {
      // Continuous, spread-out ingestion — disabled by default (LLM cost). Enable with DISPATCHER=true.
      if (process.env.DISPATCHER === 'true') startDispatcher();
    });
});
