/**
 * Creates the YouTube + FR podcast fluxes of the `data/feeds-media.ts` catalogue
 * (idempotent by name, create-only: does not touch `enabled` on an existing flux).
 * Does NOT ingest — leave it to the dispatcher / `dispatch:once`.
 *
 * Optional start date: `--since=YYYY-MM-DD` (or env `SEED_SINCE`) sets
 * `config.since` on ALL media fluxes. Without it, only the podcasts get the
 * default 15-day sliding window (YouTube channels are already bounded).
 *
 * By default the created fluxes are **disabled**; `--enable` creates them enabled.
 *
 * Usage: `pnpm --filter @ligne-claire/aggregator seed:media [--since=2026-09-01] [--enable]`
 */
import { getPrisma, type Prisma } from '@ligne-claire/db';
import { MEDIA_FEEDS } from '../data/feeds-media.js';
import { resolveSince } from './_since.js';

/** Default podcast window: only ingest the last 15 days (sliding),
 * so as not to pull the whole back catalogue (see the `MAX_ITEMS_PER_FETCH` cap). */
const PODCAST_SINCE = new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString();

async function main() {
  const prisma = getPrisma();
  const since = resolveSince();
  const enabled = process.argv.includes('--enable');
  let created = 0;
  let updated = 0;

  for (const feed of MEDIA_FEEDS) {
    // Priority: explicit --since (all fluxes) > podcast default 15 days > nothing.
    const resolvedSince =
      since ??
      (feed.kind === 'PODCAST_RSS' && feed.config.since == null ? PODCAST_SINCE : undefined);
    const withSince = resolvedSince ? { ...feed.config, since: resolvedSince } : feed.config;
    const config = withSince as unknown as Prisma.InputJsonObject;
    const existing = await prisma.flux.findFirst({ where: { name: feed.name } });
    if (existing) {
      await prisma.flux.update({
        where: { id: existing.id },
        data: { kind: feed.kind, config, schedule: feed.schedule },
      });
      updated += 1;
    } else {
      await prisma.flux.create({
        data: {
          name: feed.name,
          kind: feed.kind,
          config,
          schedule: feed.schedule,
          enabled,
          nextRunAt: enabled ? new Date() : null,
        },
      });
      created += 1;
    }
  }

  console.log(
    `${MEDIA_FEEDS.length} media flux(es) — ${created} created, ${updated} updated.` +
      `\nCreated fluxes: ${enabled ? 'ENABLED' : 'disabled (enable them in the admin)'}.` +
      (since ? `\nIngestion start (config.since): ${since}.` : ''),
  );
  await prisma.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
