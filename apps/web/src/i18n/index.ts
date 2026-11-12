import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import fr from './locales/fr.json';

/** Supported interface languages (texts stored as JSON per language). */
export const SUPPORTED_LANGS = ['fr', 'en'] as const;
export type AppLang = (typeof SUPPORTED_LANGS)[number];

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      fr: { translation: fr },
      en: { translation: en },
    },
    fallbackLng: 'fr',
    supportedLngs: SUPPORTED_LANGS as unknown as string[],
    nonExplicitSupportedLngs: true, // 'en-US' → 'en'
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
      lookupLocalStorage: 'lc_web_lang',
    },
    interpolation: { escapeValue: false },
  });

/** BCP-47 locale for `Intl` (dates, numbers) derived from the current language. */
export function currentLocale(): string {
  return i18n.language?.startsWith('en') ? 'en-US' : 'fr-FR';
}

export default i18n;
