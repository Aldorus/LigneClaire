/**
 * Bootstrap seed: an AFP source (wire) + a Google News RSS flux filtered on
 * the AFP source (FR), bounded to today's date. Idempotent (replayable).
 *
 * AFP does not expose a public RSS; Google News RSS `source:AFP` is used instead.
 * The flux carries `sourceId = AFP`: every coverage is attributed to AFP
 * (kind WIRE → PRIMARY role via BR-001).
 */
import { getPrisma } from '@ligne-claire/db';

const FLUX_NAME = 'AFP — Google News (FR)';

async function main() {
  const prisma = getPrisma();

  const afp = await prisma.source.upsert({
    where: { domain: 'afp.com' },
    create: { name: 'AFP', domain: 'afp.com', kind: 'WIRE', country: 'FR', defaultLang: 'fr' },
    update: {},
  });

  // Start bound = midnight today (UTC).
  const todayMidnight = new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`);
  const url = 'https://news.google.com/rss/search?q=source:AFP%20when:1d&hl=fr&gl=FR&ceid=FR:fr';
  const config = { url, since: todayMidnight.toISOString(), lang: 'fr' };

  const existing = await prisma.flux.findFirst({ where: { name: FLUX_NAME } });
  const flux = existing
    ? await prisma.flux.update({
        where: { id: existing.id },
        data: { config, sourceId: afp.id, enabled: true },
      })
    : await prisma.flux.create({
        data: {
          name: FLUX_NAME,
          kind: 'RSS',
          config,
          sourceId: afp.id,
          schedule: '*/15 * * * *',
          enabled: true,
          nextRunAt: new Date(),
        },
      });

  console.log('AFP source:', afp.id);
  console.log('Flux:      ', flux.id, `(${FLUX_NAME})`);
  console.log('Config:    ', JSON.stringify(config));
  console.log('\nIndex now:');
  console.log(`  pnpm --filter @ligne-claire/aggregator ingest:once ${flux.id}`);

  await prisma.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
