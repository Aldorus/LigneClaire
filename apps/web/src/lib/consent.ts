import { useSyncExternalStore } from 'react';
import * as CookieConsent from 'vanilla-cookieconsent';
import i18n from '../i18n';
import { consentConfig, consentTranslations, type ConsentCategory } from './consentConfig';

/**
 * Consent to third-party services (GDPR / ePrivacy), managed by `vanilla-cookieconsent`:
 * `analytics` (PostHog) and `thirdparty` (Google sign-in script, YouTube embeds).
 * Nothing of that is loaded until the visitor accepts the matching category.
 * The library stores the choice (+ timestamp, revision, consent id) in the `cc_cookie` cookie.
 */
export type { ConsentCategory };

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function subscribeConsent(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const uiLang = (lng?: string) => (lng?.startsWith('en') ? 'en' : 'fr');

/** Has the visitor accepted this category (and is the consent still valid)? */
export function getConsent(category: ConsentCategory): boolean {
  try {
    return CookieConsent.validConsent() && CookieConsent.acceptedCategory(category);
  } catch {
    return false;
  }
}

export function useConsent(category: ConsentCategory): boolean {
  return useSyncExternalStore(subscribeConsent, () => getConsent(category));
}

/** Opens the preferences panel (change the choice, or from a blocked feature). */
export function openConsentBanner(): void {
  CookieConsent.showPreferences();
}

/** Starts the banner. Call once, before analytics. */
export function initConsent(): void {
  void CookieConsent.run({
    ...consentConfig,
    language: { default: uiLang(i18n.language), translations: consentTranslations },
    onConsent: emit,
    onChange: ({ changedCategories }) => {
      emit();
      // Withdrawal: reload so already-loaded third-party scripts are gone.
      const withdrawn = changedCategories.some(
        (c) => !CookieConsent.acceptedCategory(c) && c !== 'necessary',
      );
      if (withdrawn) window.location.reload();
    },
  });
  i18n.on('languageChanged', (lng) => void CookieConsent.setLanguage(uiLang(lng)));
}
