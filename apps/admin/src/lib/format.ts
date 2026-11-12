import type { MantineColor } from '@mantine/core';

/** Formats an ISO date as a short local date+time (or "—"). */
export function fmtDate(iso?: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-CA', { dateStyle: 'short', timeStyle: 'short' });
}

/** Mantine color associated with a flux / run status. */
export function statusColor(status: string): MantineColor {
  switch (status) {
    case 'SUCCESS':
    case 'IDLE':
      return 'green';
    case 'RUNNING':
      return 'blue';
    case 'PARTIAL':
      return 'yellow';
    case 'ERROR':
      return 'red';
    case 'DISABLED':
      return 'gray';
    default:
      return 'gray';
  }
}

/** Color of a coverage role (BR-001). */
export function roleColor(role: string): MantineColor {
  switch (role) {
    case 'PRIMARY':
      return 'teal';
    case 'REPOST':
      return 'gray';
    case 'MENTION':
      return 'grape';
    default:
      return 'gray';
  }
}

/** LLM cost in dollars (Langfuse estimates in USD), precision suited to small amounts. */
export function fmtCost(usd?: number | null): string {
  if (usd == null) return '—';
  if (usd === 0) return '$0';
  return usd < 0.01 ? `$${usd.toFixed(4)}` : `$${usd.toFixed(2)}`;
}

/** Latency in seconds → "850 ms" / "2.4 s". */
export function fmtLatency(seconds?: number | null): string {
  if (seconds == null) return '—';
  return seconds < 1 ? `${Math.round(seconds * 1000)} ms` : `${seconds.toFixed(1)} s`;
}
