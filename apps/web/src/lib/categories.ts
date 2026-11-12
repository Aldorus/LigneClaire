/**
 * Home page sections (editorial sub-bar). Labels live in the i18n files
 * (`categories.<slug>`).
 *
 * "For you" (personal feed) and "Headlines" (everything) have no `cat` section;
 * the others filter by `EventCategory` (classification at ingestion).
 */
export const CATEGORIES = [
  { slug: 'pour-vous' },
  { slug: 'a-la-une' },
  { slug: 'international', cat: 'INTERNATIONAL' },
  { slug: 'politique', cat: 'POLITIQUE' },
  { slug: 'economie', cat: 'ECONOMIE' },
  { slug: 'societe', cat: 'SOCIETE' },
  { slug: 'sciences', cat: 'SCIENCES_TECH' },
  { slug: 'culture', cat: 'CULTURE' },
  { slug: 'sports', cat: 'SPORTS' },
  { slug: 'sante', cat: 'SANTE' },
] as const;

export const DEFAULT_CATEGORY = 'a-la-une';

/** `EventCategory` section associated with a tab slug (null = everything / personal). */
export function categoryForSlug(slug: string): string | null {
  const c = CATEGORIES.find((x) => x.slug === slug);
  return c && 'cat' in c ? c.cat : null;
}
