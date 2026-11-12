import parser from 'cron-parser';

/**
 * Computes a flux's next due date from its `schedule` (cron).
 * Returns null if the expression is invalid (the flux will not be rescheduled).
 */
export function computeNextRunAt(schedule: string, from: Date = new Date()): Date | null {
  try {
    return parser.parseExpression(schedule, { currentDate: from }).next().toDate();
  } catch {
    return null;
  }
}
