# Ligne Claire

News aggregator focused on **understanding an event in its context**:
geographic map, comparison of narratives, reliability score, noise-free topic following.

## Documentation (specs)

The reference specs (product spec, technical architecture, business rules registry
`BR-NNN`, sources & connectors, aggregator spec, web and admin frontend specs) live
**outside this repository**, in a private folder. When they are available locally,
**read them before any design or implementation task**:

- Product spec — vision and MVP scope
- Technical architecture — stack, monorepo, services
- Business rules — `BR-NNN` registry (source of truth for behaviour)
- Sources & connectors — ingestion feasibility/costs
- Aggregator spec — data model + pipeline
- Web frontend spec — public app
- Admin frontend spec — operations console

## Monorepo architecture

**pnpm workspaces + Turborepo**, everything in **TypeScript**, communication over **GraphQL**.

```
apps/
  aggregator/   ingestion backend (pull → normalize → dedup → enrich → index)
  core/         product GraphQL API backend (web + admin)
  admin/        React frontend (Vite) — pipeline operations
  web/          React frontend (Vite) — public app
packages/
  graphql-contracts/  shared SDL + codegen types (schema source of truth)
  db/                 Prisma schema + client (PostgreSQL shared by aggregator/core)
  agents/             Mastra AI layer (Claude) — enrichment & generation
  domain/             shared domain enums & types
  ui/                 design system on top of Mantine
  config/             shared tsconfig / eslint / prettier
```

> `packages/db` extends the documented layout: both backends share a single
> database, so a single Prisma schema avoids drift ("no schema drift" principle).

### Target stack (see Technical architecture)

- **GraphQL**: Yoga + Pothos (code-first) · **urql** client + graphql-codegen
- **Data**: PostgreSQL + PostGIS (geo) + pgvector (embeddings) via **Prisma**
- **Orchestration**: Inngest (cron/jobs/durable events; "dispatcher" pattern)
- **AI agents**: Mastra (TypeScript) — pipeline enrichment + product tasks
- **Frontends**: React + Vite + Mantine · **MapLibre** + **MapTiler** map
- **Real time**: GraphQL Subscriptions (graphql-ws), no polling
- **Auth**: Google OIDC (web) · RBAC (admin)

## Commands

```bash
pnpm install          # install the workspace
pnpm dev              # run everything in dev (turbo)
pnpm build            # build all packages
pnpm typecheck        # tsc --noEmit everywhere
pnpm lint             # eslint everywhere
pnpm format           # prettier --write
pnpm db:up            # start PostgreSQL (Docker: PostGIS + pgvector)
pnpm db:down          # stop the database
```

Copy `.env.example` → `.env` before starting the services.

## Progress

Built in increments (validated one by one):

- [x] **Step 1 — Monorepo foundations**: pnpm + Turborepo, `packages/config`,
      skeletons of the 4 apps + 4 packages, Docker Compose (Postgres/PostGIS/pgvector).
      `pnpm build`/`typecheck`/`lint`/`format` pass.
- [x] **Step 2 — Data & contract (admin-oriented)**: Prisma schema
      (Source/Flux/Event/EventSource/FluxRun) + PostGIS/pgvector, initial migration
      materialized, GraphQL SDL of the aggregator ops API (consumed by admin) + codegen of
      the shared types. `build`/`typecheck`/`lint`/`format` pass.
- [x] **Step 3 — `aggregator`**: **Yoga + Pothos** GraphQL server (schema validated
      against the SDL by a test), **RSS** and **YOUTUBE** connectors (via the channel RSS
      feed, no API key; API v3 upgrade to come) (`FluxConnector`), `runFlux` pipeline
      (source resolution → dedup → coverage → roles **BR-001**), **Inngest** functions
      (`flux-dispatcher` cron + `flux-run`), **AFP via Google News RSS** seed
      (`source:AFP`, FR) + `ingest:once` script.
      _Event matching (**BR-002**, `ACTIVE`): exact title-key match, then an
      **LLM judge** (`matchEvent` agent) over candidates from a 7-day window — groups
      reposts/rewordings of the same story (`pipeline/matching.ts`, gated by
      `MATCH_ON_INGEST`). `runFluxNow` inline in dev; Inngest once deployed._
- [x] **Step 4 — `admin`**: React + **Mantine** + **urql** frontend (codegen client
      against the SDL) + React Router. **Dashboard**, **Flux** (list, detail,
      creation, active toggle, "Run now"), **Runs**, **Sources** (+ system score
      override), **Events** (paginated list + detail with coverages & roles) screens.
- [~] **Step 5 — `core` + `web`** (first slice): **`core`** = product GraphQL API,
  Yoga+Pothos (SDL `core.graphql` validated by a test) — `feed`, `mediaItem`, `search`,
  `mapItems`, with (system) reliability and coverages. **`web`** = React + Mantine +
  urql + **MapLibre** (free OSM tiles): map + feed + search + event page
  (YouTube embed for videos) + **date range filter** (`FeedFilter.from/to`,
  applied to the feed AND the map; `@mantine/dates` picker on the home page).
  _Deferred: **comparator** (narratives), **topic following**, **Google OIDC auth**._
- [~] **Step 6 — Agents (Mastra)** (first agent): `packages/agents` — TypeScript AI
  layer, **Anthropic Claude** via `@ai-sdk/anthropic` (model `LLM_MODEL`,
  default `claude-haiku-5-5` on every tier, thinking effort `LLM_EFFORT` default `low`). First agent: **place extraction** (Zod structured
  output) → fills `event.places` → **the map lights up**. Requires `ANTHROPIC_API_KEY`.
  **Wired into the pipeline**: `runFlux` enriches the created events (minimal BR-003
  step, best-effort, gated by `ENRICH_ON_INGEST`/presence of a key); backfill still
  available via `pnpm --filter @ligne-claire/aggregator enrich:places`. Shared helper
  `pipeline/enrich.ts`.
- [~] **Decomposition into events (BR-005)**: `extractClaims` agent — each item is
  analysed and split into **1..N events** (focused article → 1; press review / "today's
  news" video / live blog → several), with a neutral title + summary + entities +
  places per claim. Matching (BR-002) operates on these claims (clean titles → better
  grouping). Pipeline rewritten (`ingestClaim`), gated by `CLAIM_EXTRACTION`.
  _Forward-only (existing events are not re-split; reset + run to replay)._
  _Coming: **event synthesis** (BR-006, ≥2 sources), YouTube transcripts (video
  decomposition), reliability scoring, comparison narratives, digests; Inngest workflow._
- [~] **Step 7 — Auth & RBAC**: `packages/auth` — **Google OIDC** (ID token
  verification via `google-auth-library`) + **ADMIN/OPERATOR/VIEWER** roles (allowlists
  `ADMIN_EMAILS`/`OPERATOR_EMAILS`) + `requireRole` guard. `aggregator`: authenticated
  context, `me` query, guards on mutations (OPERATOR+), and **`resetFluxIngestion`
  (ADMIN)** — deletes a flux's events/coverages/runs + resets its state, keeps sources.
  `admin`: Google sign-in (GIS), Bearer header, status + role in the header, reset
  **Danger zone** hidden unless ADMIN (double check: UI + backend).
  _Targeted reset: only deletes events **of that flux** that became orphans (never
  another flux's content). `FluxRun.skippedCount` (already-known items, skipped) is exposed
  and shown in the admin to remove the "nothing created" ambiguity._
  _**Dev bypass** `AUTH_DEV_BYPASS=true` (ADMIN everywhere) until Google is
  configured — turn off in prod. To enable Google: create an OAuth client, set
  `GOOGLE_CLIENT_ID` (backend) + `VITE_GOOGLE_CLIENT_ID` (frontend, root .env, read via
  `envDir`), put your email in `ADMIN_EMAILS`, set `AUTH_DEV_BYPASS=false`._
  _Deferred: Google login on the public `web` (infrastructure ready, to be wired); persisted accounts._

## Running the public app in dev

```bash
pnpm db:up
pnpm --filter @ligne-claire/core dev   # product API on :4000
pnpm --filter @ligne-claire/web dev    # public app on :5173
```

The web app reads `VITE_CORE_URL` (default `http://localhost:4000/graphql`).

## Running the admin in dev

The admin (`aggregator` must run alongside):

```bash
pnpm db:up                                   # database
pnpm --filter @ligne-claire/aggregator dev   # ops API on :4001
pnpm --filter @ligne-claire/admin dev        # admin on :5174
```

The admin reads `VITE_AGGREGATOR_URL` (default `http://localhost:4001/graphql`).

## Continuous ingestion (dispatcher)

An **in-process dispatcher** (`src/dispatcher.ts`) runs due fluxes according to their
`schedule`, with concurrency and a per-tick cap to **spread the load/LLM cost**.
Disabled by default. To turn it on, in `.env`:

```bash
DISPATCHER=true               # + DISPATCHER_CONCURRENCY / _MAX_PER_TICK / _INTERVAL_MS
```

then start the aggregator (`pnpm --filter @ligne-claire/aggregator dev`). A controlled
manual tick: `pnpm --filter @ligne-claire/aggregator dispatch:once [maxPerTick] [concurrency]`.
Publishers that block the VPS's datacenter IP or dropped their RSS (La Presse, Le Devoir,
National Post) use **Google News RSS** queries as flux URL (see `deploy/DEPLOY.md`, Known issues).
For a large bulk run **without LLM cost**: `CLAIM_EXTRACTION=false MATCH_ON_INGEST=false
ENRICH_ON_INGEST=false` (no decomposition/semantic dedup/geolocation, but fast and free).
In prod, replace it with the Inngest functions (`src/inngest/functions.ts`) for durability.

## Deployment

Ready-made artifacts (VPS + Docker Compose target) — see **`deploy/DEPLOY.md`**:
`deploy/backend.Dockerfile` + `deploy/frontend.Dockerfile` (nginx), `docker-compose.prod.yml`
(PostGIS+pgvector db, Prisma migrations, core/aggregator, web/admin, Caddy TLS), `.env.prod.example`.
Backend CORS configurable via `CORS_ORIGINS`. Frontends: `VITE_*` baked in at build time.

## Conventions

- **Business rules** are frozen in the business rules registry (IDs `BR-NNN`)
  **before** implementation. BR-002/003/004 are `PROPOSED` → default values in
  config, documented, to be decided.
- Open technical decisions: see Technical architecture §11.
- Code, comments, docs and commit messages are written in **English**. User-facing text
  in the web app goes through i18n (`apps/web/src/i18n/locales/{en,fr}.json`).

### Security — server-side authorization (non-negotiable rule)

**The frontend login (admin gate, Google button on the web app) is purely cosmetic.**
Authorization MUST be enforced **server-side, on EVERY resolver** — reads
**included**, not only mutations. A frontend-only check is considered absent.

- **`aggregator` (ops/admin API)**: every query and every mutation calls `assertRole(ctx, …)`
  (OPERATOR by default, ADMIN for destructive actions such as `resetFluxIngestion`).
  **Only exception: `me`**, which returns `null` for an anonymous caller (needed by the frontend gate).
  A new resolver without a guard = security bug.
- **`core` (public API)**: `feed`/`mediaItem`/`search`/`mapItems` are public **by design**;
  `me`/`updateMyPreferences` require authentication (`requireRole(ctx.user, 'VIEWER')`).
  A user's data is **isolated**: a resolver only ever touches the caller's record
  (resolved by `googleSub`) — no query enumerates/reads another user.
- **Never expose via GraphQL**: secrets (keys/tokens — they live in env, never in an exposed
  table), nor raw payloads (`EventSource.raw`).
- **`AUTH_DEV_BYPASS=true`** makes ALL requests ADMIN (dev only). **Must be
  `false` in prod** — otherwise all the guards above are bypassed.
- Both servers' context authenticates every request (`authenticateRequest` on the
  Bearer token → `ctx.user`); the guards rely on it.
