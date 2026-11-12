# PostGIS + pgvector: no official image combines both.
# Start from the official pgvector image (Debian bookworm, up-to-date repos, pgvector
# already included) and add PostGIS via apt (PGDG repo present in the image).
FROM pgvector/pgvector:pg16

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        postgresql-16-postgis-3 \
        postgresql-16-postgis-3-scripts \
    && rm -rf /var/lib/apt/lists/*

# Init script: runs on first start (empty database only).
COPY init/01-extensions.sql /docker-entrypoint-initdb.d/01-extensions.sql
