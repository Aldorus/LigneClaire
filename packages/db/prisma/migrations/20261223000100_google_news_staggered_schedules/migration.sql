-- Google News rate-limits the VPS datacenter IP (HTTP 429). Its fluxes ran every
-- 30-60 min, all on the same minute. The `when:1d` query already covers the last
-- 24 h: run them every 2-4 h on staggered minutes, never in a burst.
UPDATE "flux" f
SET "schedule" = v."schedule",
    "next_run_at" = NULL,
    "updated_at" = CURRENT_TIMESTAMP
FROM (VALUES
  ('La Presse — Actualités', '7 */2 * * *'),
  ('La Presse — International', '22 */2 * * *'),
  ('Le Devoir — Manchettes', '37 */2 * * *'),
  ('Le Devoir — Politique', '52 */2 * * *'),
  ('National Post', '7 1-23/2 * * *'),
  ('La Presse — Affaires', '22 1-23/2 * * *'),
  ('La Presse — Sports', '37 1-23/4 * * *'),
  ('La Presse — Arts', '52 3-23/4 * * *')
) AS v("name", "schedule")
WHERE f."name" = v."name";
