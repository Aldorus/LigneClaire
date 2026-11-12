/**
 * Catalogue of FR "media" fluxes: YouTube channels + podcasts. Resolved through the
 * channel pages (channelId) and the iTunes Search API (podcast feedUrl).
 * Created by `scripts/seed-media.ts`. Sources discovered at ingestion.
 */
import type { FluxKind } from '@ligne-claire/domain';

export interface MediaFeedSeed {
  name: string;
  kind: Extract<FluxKind, 'YOUTUBE' | 'PODCAST_RSS'>;
  config: { lang: string; channelId?: string; url?: string; since?: string };
  schedule: string;
}

const YT = '0 */2 * * *'; // channels: every 2 h
const POD = '0 */6 * * *'; // podcasts: every 6 h

export const MEDIA_FEEDS: MediaFeedSeed[] = [
  // --- YouTube (FR) ---
  {
    name: 'franceinfo (YouTube)',
    kind: 'YOUTUBE',
    schedule: YT,
    config: { lang: 'fr', channelId: 'UCO6K_kkdP-lnSCiO3tPx7WA' },
  },
  {
    name: 'BFMTV (YouTube)',
    kind: 'YOUTUBE',
    schedule: YT,
    config: { lang: 'fr', channelId: 'UCXwDLMDV86ldKoFVc_g8P0g' },
  },
  {
    name: 'Le Parisien (YouTube)',
    kind: 'YOUTUBE',
    schedule: YT,
    config: { lang: 'fr', channelId: 'UCfHn_8-ehdem86fEvlFg-Gw' },
  },
  {
    name: 'Public Sénat (YouTube)',
    kind: 'YOUTUBE',
    schedule: YT,
    config: { lang: 'fr', channelId: 'UCTa1bPArjpvNMgSHAb_pflA' },
  },
  {
    name: 'Brut (YouTube)',
    kind: 'YOUTUBE',
    schedule: YT,
    config: { lang: 'fr', channelId: 'UCYti3yTb2QWvLQExSmxnE2A' },
  },
  {
    name: 'Konbini (YouTube)',
    kind: 'YOUTUBE',
    schedule: YT,
    config: { lang: 'fr', channelId: 'UCHQda5vLxrH0Ff0I0kMq4zw' },
  },
  {
    name: 'ARTE (YouTube)',
    kind: 'YOUTUBE',
    schedule: YT,
    config: { lang: 'fr', channelId: 'UCwI-JbGNsojunnHbFAc0M4Q' },
  },
  {
    name: 'Blast (YouTube)',
    kind: 'YOUTUBE',
    schedule: YT,
    config: { lang: 'fr', channelId: 'UC2LBileyp3LYeQNeyMSdG4Q' },
  },
  {
    name: 'Thinkerview (YouTube)',
    kind: 'YOUTUBE',
    schedule: YT,
    config: { lang: 'fr', channelId: 'UCQgWpmt02UtJkyO32HGUASQ' },
  },
  {
    name: 'Osons Causer (YouTube)',
    kind: 'YOUTUBE',
    schedule: YT,
    config: { lang: 'fr', channelId: 'UCVeMw72tepFl1Zt5fvf9QKQ' },
  },
  {
    name: 'Nota Bene (YouTube)',
    kind: 'YOUTUBE',
    schedule: YT,
    config: { lang: 'fr', channelId: 'UCP46_MXP_WG_auH88FnfS1A' },
  },
  {
    name: 'ScienceEtonnante (YouTube)',
    kind: 'YOUTUBE',
    schedule: YT,
    config: { lang: 'fr', channelId: 'UCaNlbnghtwlsGF-KzAFThqA' },
  },
  {
    name: 'DirtyBiology (YouTube)',
    kind: 'YOUTUBE',
    schedule: YT,
    config: { lang: 'fr', channelId: 'UCtqICqGbPSbTN09K1_7VZ3Q' },
  },
  {
    name: 'Numerama (YouTube)',
    kind: 'YOUTUBE',
    schedule: YT,
    config: { lang: 'fr', channelId: 'UCAz-755tH3m8_BwaluzdJwQ' },
  },
  {
    name: 'Underscore_ (YouTube)',
    kind: 'YOUTUBE',
    schedule: YT,
    config: { lang: 'fr', channelId: 'UCWedHS9qKebauVIK2J7383g' },
  },
  {
    name: 'Micode (YouTube)',
    kind: 'YOUTUBE',
    schedule: YT,
    config: { lang: 'fr', channelId: 'UCYnvxJ-PKiGXo_tYXpWAC-w' },
  },

  // --- Podcasts (FR) ---
  {
    name: 'Transfert — Slate (podcast)',
    kind: 'PODCAST_RSS',
    schedule: POD,
    config: { lang: 'fr', url: 'https://feeds.360.audion.fm/EZqjvOzZXgWIKWg0EETBQ' },
  },
  {
    name: 'Code source — Le Parisien (podcast)',
    kind: 'PODCAST_RSS',
    schedule: POD,
    config: {
      lang: 'fr',
      url: 'https://feeds.acast.com/public/shows/9f905938-baf3-4214-bd26-65999b4899d7',
    },
  },
  {
    name: "L'Heure du Monde — Le Monde (podcast)",
    kind: 'PODCAST_RSS',
    schedule: POD,
    config: { lang: 'fr', url: 'https://feeds.acast.com/public/shows/68db9d2509b1c365e44318ca' },
  },
  {
    name: 'Hondelatte Raconte — Europe 1 (podcast)',
    kind: 'PODCAST_RSS',
    schedule: POD,
    config: {
      lang: 'fr',
      url: 'https://feeds.audiomeans.fr/feed/7773697e-dd5d-4650-808b-158712520883.xml',
    },
  },
  {
    name: 'Sur le Fil — AFP (podcast)',
    kind: 'PODCAST_RSS',
    schedule: POD,
    config: {
      lang: 'fr',
      url: 'https://feeds.audiomeans.fr/feed/a4dcd605-4f91-4532-b302-32d92f90b3b1.xml',
    },
  },
  {
    name: 'Choses à Savoir (podcast)',
    kind: 'PODCAST_RSS',
    schedule: POD,
    config: { lang: 'fr', url: 'https://feeds.acast.com/public/shows/66057de88268a800162cadf2' },
  },
  {
    name: 'Programme B — Binge (podcast)',
    kind: 'PODCAST_RSS',
    schedule: POD,
    config: {
      lang: 'fr',
      url: 'https://feeds.audiomeans.fr/feed/b3be03c6-fcb3-4052-8d10-a1ecb0e13266.xml',
    },
  },
  {
    name: 'La Story — Les Échos (podcast)',
    kind: 'PODCAST_RSS',
    schedule: POD,
    config: {
      lang: 'fr',
      url: 'https://feeds.acast.com/public/shows/07b210dd-7af5-5b41-b04d-e4eb2a19e708',
    },
  },
];
