/**
 * Adds a mix of RSS fluxes (international FR/EN press + tech) and
 * ingests them once. Idempotent (replayable): fluxes are found by name.
 * Sources are discovered automatically at ingestion (aggregator flux
 * without sourceId: the source = the feed's publisher).
 *
 * Usage: `pnpm --filter @ligne-claire/aggregator seed:sources [--no-run]`
 */
import { getPrisma, type Prisma } from '@ligne-claire/db';
import type { FluxKind } from '@ligne-claire/domain';
import { runFlux } from '../src/pipeline/run-flux.js';

interface FluxSeed {
  name: string;
  kind: FluxKind;
  config: Prisma.InputJsonObject;
  schedule: string;
}

const FLUXES: FluxSeed[] = [
  {
    name: 'France 24 — À la une (FR)',
    kind: 'RSS',
    config: { url: 'https://www.france24.com/fr/rss', lang: 'fr' },
    schedule: '*/30 * * * *',
  },
  {
    name: 'BBC News — World (EN)',
    kind: 'RSS',
    config: { url: 'https://feeds.bbci.co.uk/news/world/rss.xml', lang: 'en' },
    schedule: '*/30 * * * *',
  },
  {
    name: 'The Guardian — World (EN)',
    kind: 'RSS',
    config: { url: 'https://www.theguardian.com/world/rss', lang: 'en' },
    schedule: '*/30 * * * *',
  },
  {
    name: 'Al Jazeera — English (EN)',
    kind: 'RSS',
    config: { url: 'https://www.aljazeera.com/xml/rss/all.xml', lang: 'en' },
    schedule: '*/30 * * * *',
  },
  {
    name: 'Ars Technica (EN, tech)',
    kind: 'RSS',
    config: { url: 'https://feeds.arstechnica.com/arstechnica/index', lang: 'en' },
    schedule: '0 */3 * * *',
  },
  {
    name: 'Hacker News — Front page (EN, tech)',
    kind: 'RSS',
    config: { url: 'https://hnrss.org/frontpage', lang: 'en' },
    schedule: '0 */3 * * *',
  },
];

async function main() {
  const prisma = getPrisma();
  const run = !process.argv.includes('--no-run');

  for (const seed of FLUXES) {
    const existing = await prisma.flux.findFirst({ where: { name: seed.name } });
    const flux = existing
      ? await prisma.flux.update({
          where: { id: existing.id },
          data: { config: seed.config, schedule: seed.schedule, enabled: true },
        })
      : await prisma.flux.create({
          data: {
            name: seed.name,
            kind: seed.kind,
            config: seed.config,
            schedule: seed.schedule,
            enabled: true,
            nextRunAt: new Date(),
          },
        });
    console.log(`${existing ? '↻' : '＋'} ${flux.name} (${flux.id})`);

    if (run) {
      const r = await runFlux(flux.id, 'MANUAL');
      console.log(
        `   → ${r.status}: ${r.fetchedCount} fetched · ${r.eventsCreated} created · ` +
          `${r.eventsUpdated} updated · ${r.skippedCount} already seen`,
      );
    }
  }

  await prisma.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
