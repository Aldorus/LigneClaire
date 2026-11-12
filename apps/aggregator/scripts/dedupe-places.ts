/**
 * Heuristic backfill (no LLM): on existing events, removes the COUNTRY
 * places as soon as a finer place (CITY/REGION) is present —
 * to remove country/city duplicates on the map (e.g. Barcelona + Spain).
 *
 * New events are already cleaned at the source (`dedupePlaces`, via the
 * `country` field). This script only catches up on existing data, for free.
 *
 * Usage: `pnpm --filter @ligne-claire/aggregator dedupe:places`
 */
import { getPrisma, type Prisma } from '@ligne-claire/db';

interface StoredPlace {
  name?: string;
  granularity?: string;
  lat?: number;
  lng?: number;
}

async function main() {
  const prisma = getPrisma();
  const events = await prisma.event.findMany({ select: { id: true, places: true } });

  let changed = 0;
  let removed = 0;
  for (const e of events) {
    const places = Array.isArray(e.places) ? (e.places as StoredPlace[]) : [];
    if (places.length < 2) continue;
    const hasFiner = places.some((p) => p.granularity === 'CITY' || p.granularity === 'REGION');
    if (!hasFiner) continue;
    const kept = places.filter((p) => p.granularity !== 'COUNTRY');
    if (kept.length === places.length) continue;

    removed += places.length - kept.length;
    changed += 1;
    await prisma.event.update({
      where: { id: e.id },
      data: { places: kept as unknown as Prisma.InputJsonValue },
    });
  }

  console.log(`${changed} event(s) cleaned, ${removed} redundant COUNTRY place(s) removed.`);
  await prisma.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
