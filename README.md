# Ligne Claire

> News aggregator focused on **understanding an event in its context**:
> where it happens, which narratives clash, and how reliable the sources are.

TypeScript monorepo (pnpm + Turborepo). See [`CLAUDE.md`](./CLAUDE.md) for the detailed
architecture and progress.

## Prerequisites

- **Node.js ≥ 22** (see `.nvmrc`)
- **pnpm 9** (`corepack enable && corepack prepare pnpm@9.15.0 --activate`)
- **Docker** (local database: PostgreSQL + PostGIS + pgvector)

## Getting started

```bash
pnpm install
cp .env.example .env      # adjust if needed
pnpm db:up                # PostgreSQL (builds the PostGIS+pgvector image on first run)
pnpm dev                  # runs the apps in development
```

## Structure

| Path                         | Role                                          |
| ---------------------------- | --------------------------------------------- |
| `apps/aggregator`            | Ingestion pipeline (backend)                  |
| `apps/core`                  | Product GraphQL API (backend)                 |
| `apps/admin`                 | Pipeline operations (React frontend)          |
| `apps/web`                   | Public application (React frontend)           |
| `packages/graphql-contracts` | Shared GraphQL contract (SDL + codegen types) |
| `packages/db`                | Prisma schema + client (shared PostgreSQL)    |
| `packages/agents`            | AI agents (Mastra + Claude)                   |
| `packages/domain`            | Shared domain types                           |
| `packages/ui`                | Design system (on top of Mantine)             |
| `packages/config`            | Shared configs (tsconfig / eslint / prettier) |

## Scripts

| Command                       | Effect                     |
| ----------------------------- | -------------------------- |
| `pnpm build`                  | Build the whole workspace  |
| `pnpm dev`                    | Development (all services) |
| `pnpm typecheck`              | Type checking              |
| `pnpm lint`                   | ESLint                     |
| `pnpm test`                   | Tests (vitest)             |
| `pnpm format`                 | Prettier (write)           |
| `pnpm db:up` / `pnpm db:down` | Start / stop the database  |

## License

[MIT](LICENSE) © 2026 Aldous
