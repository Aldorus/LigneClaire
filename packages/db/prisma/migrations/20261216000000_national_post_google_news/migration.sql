-- National Post removed its RSS feed (/feed/ now serves the HTML homepage and
-- robots.txt disallows feeds). Switch the flux to a Google News RSS query on the site.
UPDATE "flux"
SET "config" = jsonb_set(
      "config",
      '{url}',
      to_jsonb('https://news.google.com/rss/search?q=site:nationalpost.com+when:1d&hl=en-CA&gl=CA&ceid=CA:en'::text)
    ),
    "updated_at" = CURRENT_TIMESTAMP
WHERE "name" = 'National Post';
