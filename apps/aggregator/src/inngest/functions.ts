import { getPrisma } from '@ligne-claire/db';
import { runFlux } from '../pipeline/run-flux.js';
import { computeNextRunAt } from '../pipeline/scheduling.js';
import { inngest } from './client.js';

/**
 * `flux-run` — durable execution of a flux, triggered by `flux/run.requested`.
 * Limited concurrency to respect each source's API quotas.
 */
export const fluxRunFn = inngest.createFunction(
  { id: 'flux-run', concurrency: 4 },
  { event: 'flux/run.requested' },
  ({ event, step }) => step.run('run-flux', () => runFlux(event.data.fluxId, event.data.trigger)),
);

/**
 * `flux-dispatcher` — frequent cron (dispatcher pattern, Aggregator spec §3bis).
 * Reads the due `enabled` fluxes (via `next_run_at`), advances their due date and emits
 * one `flux/run.requested` per flux. Postgres remains the single source of truth.
 */
export const fluxDispatcherFn = inngest.createFunction(
  { id: 'flux-dispatcher' },
  { cron: '* * * * *' },
  async ({ step }) => {
    const now = new Date();
    const due = await step.run('find-due', () => {
      const prisma = getPrisma();
      return prisma.flux.findMany({
        where: { enabled: true, OR: [{ nextRunAt: null }, { nextRunAt: { lte: now } }] },
        select: { id: true, schedule: true },
      });
    });

    for (const flux of due) {
      await step.run(`bump-${flux.id}`, () => {
        const prisma = getPrisma();
        return prisma.flux.update({
          where: { id: flux.id },
          data: { nextRunAt: computeNextRunAt(flux.schedule, now) },
        });
      });
      await step.sendEvent(`emit-${flux.id}`, {
        name: 'flux/run.requested',
        data: { fluxId: flux.id, trigger: 'SCHEDULED' },
      });
    }

    return { dispatched: due.length };
  },
);
