import type { CookieConsentConfig } from 'vanilla-cookieconsent';

/** Consent categories (the "necessary" one is always on and not listed here). */
export type ConsentCategory = 'analytics' | 'thirdparty';

type Translations = NonNullable<CookieConsentConfig['language']>['translations'];

const fr = {
  consentModal: {
    title: 'Vos données, votre choix',
    description:
      "Avec votre accord, nous utilisons des services tiers : mesure d'audience anonyme (PostHog, sans cookie), connexion Google et vidéos YouTube. Sans accord, rien n'est chargé et le site reste pleinement utilisable. Vous pouvez changer d'avis à tout moment.",
    acceptAllBtn: 'Tout accepter',
    acceptNecessaryBtn: 'Tout refuser',
    showPreferencesBtn: 'Personnaliser',
  },
  preferencesModal: {
    title: 'Préférences de confidentialité',
    acceptAllBtn: 'Tout accepter',
    acceptNecessaryBtn: 'Tout refuser',
    savePreferencesBtn: 'Enregistrer mes choix',
    closeIconLabel: 'Fermer',
    sections: [
      {
        title: 'Votre choix',
        description:
          'Choisissez les services que vous autorisez. Votre choix est conservé 6 mois et modifiable à tout moment via « Confidentialité ».',
      },
      {
        title: 'Strictement nécessaires',
        description:
          'Mémorisation de votre choix, de la langue, de la période affichée et de votre session. Toujours actifs, ils ne transmettent rien à des tiers.',
        linkedCategory: 'necessary',
      },
      {
        title: "Mesure d'audience",
        description:
          "Statistiques d'usage et rapports d'erreurs anonymes (PostHog, hébergé dans l'UE, sans cookie ni stockage local).",
        linkedCategory: 'analytics',
      },
      {
        title: 'Services tiers',
        description:
          'Connexion avec Google (charge un script de google.com) et lecture des vidéos YouTube (youtube-nocookie.com). Ces services reçoivent votre adresse IP.',
        linkedCategory: 'thirdparty',
      },
    ],
  },
};

const en = {
  consentModal: {
    title: 'Your data, your choice',
    description:
      'With your consent, we use third-party services: anonymous audience measurement (PostHog, cookieless), Google sign-in and YouTube videos. Without it, nothing is loaded and the site stays fully usable. You can change your mind at any time.',
    acceptAllBtn: 'Accept all',
    acceptNecessaryBtn: 'Reject all',
    showPreferencesBtn: 'Customize',
  },
  preferencesModal: {
    title: 'Privacy preferences',
    acceptAllBtn: 'Accept all',
    acceptNecessaryBtn: 'Reject all',
    savePreferencesBtn: 'Save my choices',
    closeIconLabel: 'Close',
    sections: [
      {
        title: 'Your choice',
        description:
          'Choose which services you allow. Your choice is kept for 6 months and can be changed at any time via "Privacy choices".',
      },
      {
        title: 'Strictly necessary',
        description:
          'Remembers your choice, language, displayed period and session. Always on; nothing is sent to third parties.',
        linkedCategory: 'necessary',
      },
      {
        title: 'Audience measurement',
        description:
          'Anonymous usage statistics and error reports (PostHog, hosted in the EU, no cookie or local storage).',
        linkedCategory: 'analytics',
      },
      {
        title: 'Third-party services',
        description:
          'Google sign-in (loads a script from google.com) and YouTube video playback (youtube-nocookie.com). These services receive your IP address.',
        linkedCategory: 'thirdparty',
      },
    ],
  },
};

export const consentTranslations: Translations = { fr, en };

export const consentConfig: Omit<CookieConsentConfig, 'language' | 'onConsent' | 'onChange'> = {
  mode: 'opt-in',
  // Bump when the purposes change: everyone is asked again.
  revision: 1,
  respectGpc: true,
  cookie: { name: 'cc_cookie', expiresAfterDays: 182 },
  guiOptions: {
    consentModal: { layout: 'box inline', position: 'bottom left', equalWeightButtons: true },
    preferencesModal: { layout: 'box', equalWeightButtons: true },
  },
  categories: {
    necessary: { enabled: true, readOnly: true },
    analytics: {},
    thirdparty: {},
  },
};
