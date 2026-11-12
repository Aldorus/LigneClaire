/**
 * Remembers the period (date filter) in localStorage.
 * A range ending today is stored as RELATIVE ("last N
 * days") so that it keeps sliding from one day to the next: "Today" picked
 * yesterday becomes today again, not yesterday. Other ranges stay absolute.
 */
export type DateRange = [Date | null, Date | null];

const DAY_MS = 24 * 60 * 60 * 1000;

type Stored = { rel: number } | { from: string | null; to: string | null };

function today(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}
const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

export function loadRange(key: string, fallback: () => DateRange): DateRange {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback();
    const s = JSON.parse(raw) as Stored;
    if ('rel' in s) {
      const end = today();
      return [new Date(end.getTime() - s.rel * DAY_MS), end];
    }
    return [s.from ? new Date(s.from) : null, s.to ? new Date(s.to) : null];
  } catch {
    return fallback();
  }
}

export function saveRange(key: string, [from, to]: DateRange): void {
  let s: Stored;
  const end = midnight(today());
  if (from && to && midnight(to) === end) {
    s = { rel: Math.round((end - midnight(from)) / DAY_MS) };
  } else {
    s = { from: from?.toISOString() ?? null, to: to?.toISOString() ?? null };
  }
  try {
    localStorage.setItem(key, JSON.stringify(s));
  } catch {
    /* storage unavailable */
  }
}
