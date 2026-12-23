-- "Already ingested?" lookup by URL before the LLM extraction (avoids paying again
-- for an item already known, e.g. overlapping Google News queries).
CREATE INDEX "event_source_url_idx" ON "event_source"("url");
