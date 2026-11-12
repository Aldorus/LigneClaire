-- Recentrage sur le Canada (FR + EN à égalité) — décidé le 2026-10-20.
-- 1. Désactive TOUS les flux existants (rien n'est supprimé : events, couvertures et
--    historique de runs sont conservés ; un flux peut être réactivé depuis l'admin).
-- 2. Crée les 34 flux canadiens, 17 FR + 17 EN (vérifiés le 2026-10-20 par le connecteur RSS), ou réactive ceux qui existent déjà
--    sous le même nom (ex. « CBC — Top Stories (EN) »).
-- `config.since` = début du jour de la migration : le premier passage n'ingère pas tout
-- l'historique des flux (maîtrise du coût LLM). Flux dus immédiatement pour le dispatcher.

UPDATE "flux"
SET "enabled" = false, "status" = 'DISABLED', "next_run_at" = NULL, "updated_at" = CURRENT_TIMESTAMP;

CREATE TEMP TABLE "canada_feeds" ("name" TEXT, "url" TEXT, "lang" TEXT, "schedule" TEXT);
INSERT INTO "canada_feeds" ("name", "url", "lang", "schedule") VALUES
  ('Radio-Canada — À la une', 'https://ici.radio-canada.ca/rss/4159', 'fr', '*/30 * * * *'),
  ('Radio-Canada — Info en continu', 'https://ici.radio-canada.ca/rss/1000524', 'fr', '*/30 * * * *'),
  ('Radio-Canada — Politique', 'https://ici.radio-canada.ca/rss/771', 'fr', '*/30 * * * *'),
  ('Radio-Canada — Économie', 'https://ici.radio-canada.ca/rss/5717', 'fr', '0 * * * *'),
  ('Radio-Canada — International', 'https://ici.radio-canada.ca/rss/96', 'fr', '*/30 * * * *'),
  ('Radio-Canada — Sports', 'https://ici.radio-canada.ca/rss/1000057', 'fr', '0 */2 * * *'),
  ('Radio-Canada — Arts', 'https://ici.radio-canada.ca/rss/4175', 'fr', '0 */3 * * *'),
  ('La Presse — Actualités', 'https://www.lapresse.ca/actualites/rss', 'fr', '*/30 * * * *'),
  ('La Presse — International', 'https://www.lapresse.ca/international/rss', 'fr', '*/30 * * * *'),
  ('La Presse — Affaires', 'https://www.lapresse.ca/affaires/rss', 'fr', '0 * * * *'),
  ('La Presse — Sports', 'https://www.lapresse.ca/sports/rss', 'fr', '0 */2 * * *'),
  ('La Presse — Arts', 'https://www.lapresse.ca/arts/rss', 'fr', '0 */3 * * *'),
  ('Le Devoir — Manchettes', 'https://www.ledevoir.com/rss/manchettes.xml', 'fr', '*/30 * * * *'),
  ('Le Devoir — Politique', 'https://www.ledevoir.com/rss/section/politique.xml', 'fr', '*/30 * * * *'),
  ('Le Journal de Montréal', 'https://www.journaldemontreal.com/rss.xml', 'fr', '*/30 * * * *'),
  ('Le Journal de Québec', 'https://www.journaldequebec.com/rss.xml', 'fr', '*/30 * * * *'),
  ('L''actualité', 'https://lactualite.com/feed/', 'fr', '0 */3 * * *'),
  ('CBC — Top Stories (EN)', 'https://www.cbc.ca/webfeed/rss/rss-topstories', 'en', '*/30 * * * *'),
  ('CBC — Canada', 'https://www.cbc.ca/webfeed/rss/rss-canada', 'en', '*/30 * * * *'),
  ('CBC — Politics', 'https://www.cbc.ca/webfeed/rss/rss-politics', 'en', '*/30 * * * *'),
  ('CBC — Business', 'https://www.cbc.ca/webfeed/rss/rss-business', 'en', '0 * * * *'),
  ('CBC — World', 'https://www.cbc.ca/webfeed/rss/rss-world', 'en', '*/30 * * * *'),
  ('CBC — Sports', 'https://www.cbc.ca/webfeed/rss/rss-sports', 'en', '0 */2 * * *'),
  ('CBC — Technology & Science', 'https://www.cbc.ca/webfeed/rss/rss-technology', 'en', '0 */2 * * *'),
  ('CBC — Arts', 'https://www.cbc.ca/webfeed/rss/rss-arts', 'en', '0 */3 * * *'),
  ('CBC — Health', 'https://www.cbc.ca/webfeed/rss/rss-health', 'en', '0 */3 * * *'),
  ('Global News', 'https://globalnews.ca/feed/', 'en', '*/30 * * * *'),
  ('Global News — Canada', 'https://globalnews.ca/canada/feed/', 'en', '*/30 * * * *'),
  ('Global News — Politics', 'https://globalnews.ca/politics/feed/', 'en', '*/30 * * * *'),
  ('The Globe and Mail — Canada', 'https://www.theglobeandmail.com/arc/outboundfeeds/rss/category/canada/', 'en', '*/30 * * * *'),
  ('The Globe and Mail — Politics', 'https://www.theglobeandmail.com/arc/outboundfeeds/rss/category/politics/', 'en', '*/30 * * * *'),
  ('The Globe and Mail — Business', 'https://www.theglobeandmail.com/arc/outboundfeeds/rss/category/business/', 'en', '0 * * * *'),
  ('The Globe and Mail — World', 'https://www.theglobeandmail.com/arc/outboundfeeds/rss/category/world/', 'en', '*/30 * * * *'),
  ('National Post', 'https://nationalpost.com/feed/', 'en', '*/30 * * * *');

-- Flux déjà présents sous le même nom : mise à jour de la config + réactivation.
UPDATE "flux" f
SET "config" = jsonb_build_object(
      'url', c."url",
      'lang', c."lang",
      'since', to_char(date_trunc('day', now() AT TIME ZONE 'UTC'), 'YYYY-MM-DD"T"HH24:MI:SS.000"Z"')
    ),
    "schedule" = c."schedule",
    "enabled" = true,
    "status" = 'IDLE',
    "next_run_at" = CURRENT_TIMESTAMP,
    "updated_at" = CURRENT_TIMESTAMP
FROM "canada_feeds" c
WHERE f."name" = c."name";

-- Nouveaux flux.
INSERT INTO "flux" ("id", "name", "kind", "config", "schedule", "enabled", "status", "next_run_at", "updated_at")
SELECT
  gen_random_uuid(),
  c."name",
  'RSS',
  jsonb_build_object(
    'url', c."url",
    'lang', c."lang",
    'since', to_char(date_trunc('day', now() AT TIME ZONE 'UTC'), 'YYYY-MM-DD"T"HH24:MI:SS.000"Z"')
  ),
  c."schedule",
  true,
  'IDLE',
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
FROM "canada_feeds" c
WHERE NOT EXISTS (SELECT 1 FROM "flux" f WHERE f."name" = c."name");

DROP TABLE "canada_feeds";
