/**
 * Bulk-creates the fluxes of the `data/feeds.ts` catalogue (idempotent by name).
 * By default: create/update only (fast, no LLM calls).
 * With `--run`: also ingests each flux (slow + costly: enrichment +
 * LLM matching per item). Prefer letting the dispatcher ingest over time.
 *
 * Optional ingestion start date: `--since=YYYY-MM-DD` (or env `SEED_SINCE`)
 * sets `config.since` on the fluxes → only ingests items published from then on.
 *
 * By default the created fluxes are **disabled** (nothing is ingested until they are
 * enabled in the admin); `--enable` creates them enabled + due immediately.
 *
 * Usage: `pnpm --filter @ligne-claire/aggregator seed:feeds [--since=2026-09-01] [--enable] [--run]`
 */
import { flushTracing } from '@ligne-claire/agents';
import { getPrisma, type Prisma } from '@ligne-claire/db';
import { FEEDS, SCHEDULE_BY_CATEGORY } from '../data/feeds.js';
import { runFlux } from '../src/pipeline/run-flux.js';
import { resolveSince } from './_since.js';

async function main() {
  const prisma = getPrisma();
  const doRun = process.argv.includes('--run');
  const enabled = process.argv.includes('--enable');
  const since = resolveSince();

  let created = 0;
  let updated = 0;

  for (const feed of FEEDS) {
    const config = {
      url: feed.url,
      lang: feed.lang,
      ...(since ? { since } : {}),
    } as Prisma.InputJsonObject;
    const schedule = feed.schedule ?? SCHEDULE_BY_CATEGORY[feed.category];

    const existing = await prisma.flux.findFirst({ where: { name: feed.name } });
    let fluxId: string;
    if (existing) {
      // `enabled` is NOT touched: the enabled/disabled state chosen in the UI is preserved.
      await prisma.flux.update({
        where: { id: existing.id },
        data: { config, schedule },
      });
      fluxId = existing.id;
      updated += 1;
    } else {
      const flux = await prisma.flux.create({
        data: {
          name: feed.name,
          kind: 'RSS',
          config,
          schedule,
          enabled,
          // Due immediately only if enabled (a disabled flux is not dispatched).
          nextRunAt: enabled ? new Date() : null,
        },
      });
      fluxId = flux.id;
      created += 1;
    }

    if (doRun) {
      try {
        const r = await runFlux(fluxId, 'MANUAL');
        console.log(
          `  → ${feed.name}: ${r.status} · ${r.eventsCreated}c / ${r.eventsUpdated}u / ${r.skippedCount}s`,
        );
      } catch (err) {
        console.error(`  ✗ ${feed.name}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
  }

  console.log(
    `\n${FEEDS.length} flux(es) in the catalogue — ${created} created, ${updated} updated.` +
      `\nCreated fluxes: ${enabled ? 'ENABLED' : 'disabled (enable them in the admin)'}.` +
      (since ? `\nIngestion start (config.since): ${since}.` : '') +
      (doRun ? '' : '\nRun with --run to ingest, or let the dispatcher do it.'),
  );
  await prisma.$disconnect();
}

// Flush the LLM traces (Langfuse) before the script exits.
main()
  .then(() => flushTracing())
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
