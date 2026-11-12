import { getPrisma } from '@ligne-claire/db';
import { runFlux } from './pipeline/run-flux.js';
import { computeNextRunAt } from './pipeline/scheduling.js';

/**
 * In-process dispatcher (Aggregator spec §3bis pattern, dev version).
 *
 * At a regular interval, it claims the due `enabled` fluxes (`next_run_at` passed),
 * advances their due date, then runs them with limited concurrency and a
 * per-tick cap — to spread the load (and the LLM cost) instead of a spike.
 * Postgres remains the single source of truth (each flux's `schedule`).
 *
 * In prod, this role is held by the Inngest functions (`inngest/functions.ts`)
 * for durability (retries, resumption); here simplicity wins.
 */

interface DispatchOptions {
  concurrency: number;
  maxPerTick: number;
}

async function runWithConcurrency<T>(
  items: T[],
  concurrency: number,
  worker: (item: T) => Promise<void>,
): Promise<void> {
  const queue = [...items];
  const runners = Array.from({ length: Math.min(concurrency, queue.length) }, async () => {
    for (let item = queue.shift(); item !== undefined; item = queue.shift()) {
      await worker(item);
    }
  });
  await Promise.all(runners);
}

/** One tick: claims the due fluxes (advances `next_run_at`) then runs them. Returns the number processed. */
export async function dispatchTick(opts: DispatchOptions): Promise<number> {
  const prisma = getPrisma();
  const now = new Date();

  const due = await prisma.flux.findMany({
    where: { enabled: true, OR: [{ nextRunAt: null }, { nextRunAt: { lte: now } }] },
    orderBy: [{ nextRunAt: { sort: 'asc', nulls: 'first' } }],
    take: opts.maxPerTick,
    select: { id: true, name: true, schedule: true },
  });
  if (due.length === 0) return 0;

  // Claim: advance the due date right away so the next tick does not pick them again.
  await Promise.all(
    due.map((f) =>
      prisma.flux.update({
        where: { id: f.id },
        data: { nextRunAt: computeNextRunAt(f.schedule, now) },
      }),
    ),
  );

  await runWithConcurrency(due, opts.concurrency, async (f) => {
    try {
      await runFlux(f.id, 'SCHEDULED');
    } catch (err) {
      console.warn(`[dispatcher] ${f.name}: ${err instanceof Error ? err.message : String(err)}`);
    }
  });

  return due.length;
}

let ticking = false;

/** Starts the dispatcher loop (call at boot if `DISPATCHER=true`). */
export function startDispatcher(): void {
  const intervalMs = Number(process.env.DISPATCHER_INTERVAL_MS ?? 60_000);
  const concurrency = Number(process.env.DISPATCHER_CONCURRENCY ?? 2);
  const maxPerTick = Number(process.env.DISPATCHER_MAX_PER_TICK ?? 10);

  console.log(
    `[dispatcher] active — tick ${intervalMs}ms · concurrency ${concurrency} · max ${maxPerTick}/tick`,
  );

  const tick = async (): Promise<void> => {
    if (ticking) return; // no overlap
    ticking = true;
    try {
      const n = await dispatchTick({ concurrency, maxPerTick });
      if (n > 0) console.log(`[dispatcher] ${n} flux(es) run`);
    } catch (err) {
      console.warn(`[dispatcher] tick error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      ticking = false;
    }
  };

  setInterval(() => void tick(), intervalMs);
  void tick(); // first tick right away
}
