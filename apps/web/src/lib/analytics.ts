import posthog from 'posthog-js';
import { getConsent, subscribeConsent } from './consent';

/**
 * Usage analytics + error tracking (PostHog) of the public app.
 * Inactive without `VITE_POSTHOG_KEY` and **until the visitor accepts** (consent banner, `analytics` category).
 * Also **cookieless** (`cookieless_mode`): no cookie or local storage.
 * ⚠️ Cookieless mode must also be enabled in the PostHog project settings,
 * otherwise the events are ignored.
 */
const KEY = import.meta.env.VITE_POSTHOG_KEY as string | undefined;
export const analyticsEnabled = Boolean(KEY);

let started = false;

/** Starts analytics now if consent is granted, otherwise as soon as it is. */
export function initAnalyticsOnConsent(): void {
  const run = () => {
    if (getConsent('analytics')) initAnalytics();
  };
  run();
  subscribeConsent(run);
}

function initAnalytics(): void {
  if (!KEY || started) return;
  started = true;
  posthog.init(KEY, {
    api_host:
      (import.meta.env.VITE_POSTHOG_HOST as string | undefined) ?? 'https://eu.i.posthog.com',
    defaults: '2026-01-30', // SPA pageviews (history_change), autocapture, etc.
    cookieless_mode: 'always',
    person_profiles: 'identified_only',
    capture_exceptions: true, // unhandled JS errors + rejected promises
  });
  posthog.register({ app: 'web' });
}

/** Attaches the events to the signed-in account (internal id only, never the email). */
export function identifyUser(userId: string | null): void {
  if (!KEY || !started) return;
  if (userId) posthog.identify(userId);
  else posthog.reset();
}

/** Named usage event (e.g. `search_performed`). */
export function track(event: string, properties?: Record<string, unknown>): void {
  if (KEY && started) posthog.capture(event, properties);
}

export { posthog };
