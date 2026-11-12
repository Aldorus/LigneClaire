import { currentLocale } from '../i18n';

/** Formats an ISO date as a short local date+time (current language). */
export function fmtDate(iso?: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString(currentLocale(), { dateStyle: 'medium', timeStyle: 'short' });
}

export type ReliabilityKey = 'notRated' | 'high' | 'medium' | 'low';
/** Level (i18n key) + color of a displayed reliability score (0..1, or not rated). */
export function reliabilityLevel(score?: number | null): { key: ReliabilityKey; color: string } {
  if (score == null) return { key: 'notRated', color: 'gray' };
  if (score >= 0.75) return { key: 'high', color: 'green' };
  if (score >= 0.5) return { key: 'medium', color: 'yellow' };
  return { key: 'low', color: 'red' };
}

/** Extracts a YouTube video's ID from its URL (watch/shorts/youtu.be). */
export function youtubeId(url: string): string | null {
  const m = url.match(/(?:v=|\/shorts\/|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  return m ? m[1]! : null;
}
