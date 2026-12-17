# Deployment — Ligne Claire

Two possible targets:

- **Target A — single VPS + Docker Compose**: everything containerized (database included), Caddy TLS.
  File `docker-compose.prod.yml`. See right below.
- **Target B — Supabase + Vercel + VPS**: managed database (Supabase), frontends on Vercel,
  only the backends on a small VPS (~$6/month). File `docker-compose.supabase.yml`.
  See the "Target B" section further down. This is the cheapest option for a PoC.

---

# Target A — single VPS (all-in-one)

## Prerequisites

- A Linux server with **Docker** + **docker compose v2**, ports **80/443** open.
- **4 subdomains** in DNS pointing to the server's IP (web, admin, api = core, ops = aggregator).
- A **Google OAuth client** (see below) and an **Anthropic key**.

## Steps

```bash
git clone <repo> && cd LigneClaire
cp .env.prod.example .env.prod
# edit .env.prod: passwords, domains, keys, admin emails…

docker compose --env-file .env.prod -f docker-compose.prod.yml up -d --build
```

What it does: builds the PostGIS+pgvector database, applies the **Prisma migrations**
(`migrate` service), starts `core`/`aggregator`/`web`/`admin`, and `caddy`, which obtains
the TLS certificates and routes each subdomain.

Always pass `--env-file .env.prod`: Compose only reads `.env` by default, so without it
every variable is blank (e.g. Postgres refuses to start without `POSTGRES_PASSWORD`).
The two targets use **different compose files and different `.env.prod` contents**: do not
mix them (Target B has no local database, so no `POSTGRES_*`).

Checks: `docker compose --env-file .env.prod -f docker-compose.prod.yml ps`, then open `https://<WEB_DOMAIN>`.

## Google OIDC (required unless bypassed)

1. Google Cloud Console → _Credentials_ → _OAuth client ID_ → **Web application**.
2. **Authorized JavaScript origins**: `https://<WEB_DOMAIN>` and `https://<ADMIN_DOMAIN>`.
3. Copy the _Client ID_ into `.env.prod`: `GOOGLE_CLIENT_ID` **and** `VITE_GOOGLE_CLIENT_ID`.
4. `ADMIN_EMAILS=your-email`; keep `AUTH_DEV_BYPASS=false`.
5. Rebuild the frontends if you change a `VITE_*` variable (baked in at build time):
   `docker compose --env-file .env.prod -f docker-compose.prod.yml up -d --build web admin`.

## Seeding the sources

The runtime image ships the whole workspace (tsx included), so the scripts run in the
`aggregator` container. Create the feed catalogue (without ingesting it):

```bash
docker compose -f docker-compose.prod.yml exec \
  -e DATABASE_URL="$DATABASE_URL" -e ANTHROPIC_API_KEY="$ANTHROPIC_API_KEY" \
  aggregator sh -c "cd /app/apps/aggregator && pnpm exec tsx scripts/seed-feeds.ts"
```

Then the **dispatcher** (`DISPATCHER=true`, already enabled) ingests the `enabled` fluxes
continuously. For a synthesis backfill: same with `scripts/synth-events.ts`.
(The variables are already injected into the container via `.env.prod`.)

---

# Target B — Supabase + Vercel + VPS

Split: **DB → Supabase** (PostGIS + pgvector), **web + admin → Vercel** (static Vite
builds), **core + aggregator + Caddy → VPS** (`docker-compose.supabase.yml`).

## 1. Supabase (database)

1. Create a Supabase project (the free plan is fine for a PoC).
2. **Extensions** `postgis` + `vector`: **automatic** — the initial migration runs
   `CREATE EXTENSION IF NOT EXISTS`, so `prisma migrate deploy` (`migrate` service)
   creates them. To enable/check them by hand, the easiest is the **SQL Editor** (not the
   Database → Extensions menu):
   ```sql
   create extension if not exists postgis;
   create extension if not exists vector;
   -- check: must return 2 rows
   select extname, extversion from pg_extension where extname in ('postgis','vector');
   ```
3. **Project Settings → Database → Connection string**: get
   - the **Transaction pooler** (port **6543**) → `DATABASE_URL` (append `?pgbouncer=true&sslmode=require`);
   - the **direct connection** (port **5432**) → `DIRECT_URL` (`?sslmode=require`).

> Why two URLs: the app goes through the pooler (PgBouncer), but `prisma migrate`
> needs a direct connection (PgBouncer does not support migration queries).
> The Prisma schema declares `url` (pooler) + `directUrl` (direct).

⚠️ **Free plan = 500 MB.** `EventSource.raw` stores the raw item content → watch the
size (`Database → Reports`); if needed, purge/truncate `raw` on old items.

## 2. VPS (core + aggregator)

Prerequisites: Docker + docker compose v2, ports 80/443, **2 subdomains** in DNS →
VPS: `api.` (core) and `ops.` (aggregator).

```bash
git clone <repo> && cd LigneClaire
cp .env.supabase.example .env.prod
# edit .env.prod: DATABASE_URL + DIRECT_URL (Supabase), CORS_ORIGINS (Vercel domains),
# ANTHROPIC_API_KEY, GOOGLE_CLIENT_ID, ADMIN_EMAILS…

docker compose --env-file .env.prod -f docker-compose.supabase.yml up -d --build
```

What it does: `migrate` applies the Prisma migrations on Supabase (via `DIRECT_URL`),
then `core`/`aggregator` start and `caddy` obtains TLS for `api.` and `ops.`.
Seeding the sources: same as Target A ("Seeding" section, `aggregator` container).

The GitHub workflow `.github/workflows/deploy.yml` redeploys the backends on every push to
`main` (SSH to the VPS; secrets `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`, `SLACK_WEBHOOK`).

## 3. Vercel (web + admin)

Two Vercel projects, both pointing at this repo (pnpm monorepo). Set the
**Root Directory** to the app's folder: Vercel detects the pnpm workspace, installs
at the root and builds the app. A `vercel.json` is already provided in each app (Vite
framework + **SPA rewrites** — required so that `/event/:id` does not return a 404).

| Project | Root Directory | Build / Output       | Build variables                                                             |
| ------- | -------------- | -------------------- | --------------------------------------------------------------------------- |
| web     | `apps/web`     | auto (Vite → `dist`) | `VITE_CORE_URL=https://api.<domain>/graphql`, `VITE_GOOGLE_CLIENT_ID`       |
| admin   | `apps/admin`   | auto (Vite → `dist`) | `VITE_AGGREGATOR_URL=https://ops.<domain>/graphql`, `VITE_GOOGLE_CLIENT_ID` |

- The `build` runs `graphql-codegen` against the **local SDL** (`packages/graphql-contracts`) — no backend needed at build time.
- `VITE_*` variables are **baked in at build time** → changing a URL/Client ID requires a Vercel redeploy.
- Copy the final Vercel domains into **`CORS_ORIGINS`** (VPS `.env.prod`), then
  restart the backends: `docker compose --env-file .env.prod -f docker-compose.supabase.yml up -d core aggregator`.
- Google OIDC: add the Vercel domains to the _Authorized JavaScript origins_ (see the OIDC section above).

---

## Known issues / limits

- **Inngest**: the durable functions exist (`apps/aggregator/src/inngest/`) but are
  not served over HTTP yet. In prod we use the **in-process dispatcher**
  (`DISPATCHER=true`). Moving to Inngest = wire an `/api/inngest` endpoint + a worker.
- **Blocked feeds** (anti-bot 403: Les Échos, Libération…): keep them disabled or
  go through a proxy/dedicated API. Publishers that block **datacenter IPs** (La Presse,
  Le Devoir: 403 from the VPS while fine from a home IP) or removed their RSS (National Post)
  are ingested through a **Google News RSS query** instead
  (`https://news.google.com/rss/search?q=site:<domain>[/section]+when:1d&hl=…&gl=CA&ceid=…`).
  Changing a flux URL in `apps/aggregator/data/feeds.ts` does not update existing rows
  (seed is idempotent by name): add a Prisma migration that updates `flux.config.url`.
  A feed URL that returns an HTML page now fails with an explicit error.
- **YouTube**: via the channel RSS feed (metadata); the Data API v3 (transcripts) is still to do.
- **Secrets**: `.env.prod` contains secrets → kept out of Git (already in `.gitignore` via `.env.*`).
  For a "serious" prod, use the host's secret manager.
- **Images**: the backend runtime ships the whole workspace (simple, not minimal); a
  `pnpm deploy --prod` variant would reduce the size later.
