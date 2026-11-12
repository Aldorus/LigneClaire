import posthog from 'posthog-js';

/**
 * Usage analytics + error tracking (PostHog) for the admin (internal tool).
 * Inactive without `VITE_POSTHOG_KEY`.
 */
const KEY = import.meta.env.VITE_POSTHOG_KEY as string | undefined;
export const analyticsEnabled = Boolean(KEY);

export function initAnalytics(): void {
  if (!KEY) return;
  posthog.init(KEY, {
    api_host:
      (import.meta.env.VITE_POSTHOG_HOST as string | undefined) ?? 'https://eu.i.posthog.com',
    defaults: '2026-01-30',
    person_profiles: 'identified_only',
    capture_exceptions: true,
  });
  posthog.register({ app: 'admin' });
}

/** Signed-in operator (internal tool: the email is the useful identifier). */
export function identifyOperator(email: string | null, role?: string): void {
  if (!KEY) return;
  if (email) posthog.identify(email, { role });
  else posthog.reset();
}

export { posthog };
