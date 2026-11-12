/**
 * Resolves the optional "ingestion start date" passed to the seed scripts.
 * Source: argument `--since=YYYY-MM-DD` (or `--since YYYY-MM-DD`), otherwise the
 * `SEED_SINCE` env variable. Returns an ISO 8601 string, or `undefined` if absent.
 *
 * Set as `config.since` on the fluxes, this bound keeps ingestion from pulling
 * a feed's whole history (the connectors honour it as a floor).
 */
export function resolveSince(argv: string[] = process.argv): string | undefined {
  let raw: string | undefined;

  const eq = argv.find((a) => a.startsWith('--since='));
  if (eq) {
    raw = eq.slice('--since='.length);
  } else {
    const i = argv.indexOf('--since');
    if (i !== -1 && argv[i + 1]) raw = argv[i + 1];
  }
  raw ??= process.env.SEED_SINCE;
  if (!raw) return undefined;

  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) {
    throw new Error(`Invalid --since date: "${raw}" (expected ISO, e.g. 2026-09-01).`);
  }
  return d.toISOString();
}
