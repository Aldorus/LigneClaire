/**
 * Common arguments of the backfill scripts:
 *   [limit] [--today | --since=YYYY-MM-DD]
 * `--today` = since midnight (server local time); `--since` = since that date.
 */
export interface BackfillArgs {
  limit?: number;
  since?: Date;
}

export function parseBackfillArgs(argv: string[] = process.argv.slice(2)): BackfillArgs {
  const out: BackfillArgs = {};
  for (const a of argv) {
    if (a === '--today') {
      const now = new Date();
      out.since = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    } else if (a.startsWith('--since=')) {
      const d = new Date(`${a.slice('--since='.length)}T00:00:00`);
      if (Number.isNaN(d.getTime())) throw new Error(`Invalid date: ${a}`);
      out.since = d;
    } else if (/^\d+$/.test(a)) {
      out.limit = Number(a);
    }
  }
  return out;
}

export function describeBackfill({ limit, since }: BackfillArgs): string {
  const parts = [since ? `since ${since.toLocaleString('en-CA')}` : 'all dates'];
  if (limit) parts.push(`limit ${limit}`);
  return parts.join(', ');
}
