-- La Presse and Le Devoir return 403 to the VPS datacenter IP. Switch their fluxes
-- to Google News RSS queries scoped to the site/section.
UPDATE "flux" f
SET "config" = jsonb_set(f."config", '{url}', to_jsonb(v."url")),
    "updated_at" = CURRENT_TIMESTAMP
FROM (VALUES
  ('La Presse — Actualités', 'https://news.google.com/rss/search?q=site:lapresse.ca/actualites+when:1d&hl=fr-CA&gl=CA&ceid=CA:fr'),
  ('La Presse — International', 'https://news.google.com/rss/search?q=site:lapresse.ca/international+when:1d&hl=fr-CA&gl=CA&ceid=CA:fr'),
  ('La Presse — Affaires', 'https://news.google.com/rss/search?q=site:lapresse.ca/affaires+when:1d&hl=fr-CA&gl=CA&ceid=CA:fr'),
  ('La Presse — Sports', 'https://news.google.com/rss/search?q=site:lapresse.ca/sports+when:1d&hl=fr-CA&gl=CA&ceid=CA:fr'),
  ('La Presse — Arts', 'https://news.google.com/rss/search?q=site:lapresse.ca/arts+when:1d&hl=fr-CA&gl=CA&ceid=CA:fr'),
  ('Le Devoir — Manchettes', 'https://news.google.com/rss/search?q=site:ledevoir.com+when:1d&hl=fr-CA&gl=CA&ceid=CA:fr'),
  ('Le Devoir — Politique', 'https://news.google.com/rss/search?q=site:ledevoir.com/politique+when:1d&hl=fr-CA&gl=CA&ceid=CA:fr')
) AS v("name", "url")
WHERE f."name" = v."name";
