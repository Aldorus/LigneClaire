# syntax=docker/dockerfile:1
# Image for the Node backends (core / aggregator).
# Build : docker build -f deploy/backend.Dockerfile --build-arg APP=core .
# Exact version: forces pulling the patched image (a floating tag stays cached
# on the VPS). 22.23.4 = security fix of 2026-10-21 (High CVEs: Brotli, TLS, DNS).
FROM node:22.23.4-slim AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH
RUN corepack enable \
  && corepack prepare pnpm@9.15.0 --activate \
  && apt-get update \
  && apt-get install -y --no-install-recommends openssl \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app

FROM base AS build
# 1. Fetch the dependencies from the lockfile ONLY. This layer (the heaviest:
#    downloading the whole dependency graph) stays cached as long as pnpm-lock.yaml
#    does not change — a plain code change no longer invalidates it.
#    Shared between the core and aggregator images (independent of APP).
COPY pnpm-lock.yaml ./
RUN pnpm fetch
# 2. Copy the workspace and install OFFLINE from the already-populated store (fast).
COPY . .
RUN pnpm install --frozen-lockfile --prefer-offline
# 3. Build the app + its workspace dependencies (also generates the Prisma client).
ARG APP
RUN pnpm --filter "@ligne-claire/${APP}..." build

FROM base AS runtime
ARG APP
ENV NODE_ENV=production
# Ship the built workspace (node_modules includes the Prisma client + engines).
COPY --from=build /app /app
WORKDIR /app/apps/${APP}
# Variables provided at runtime: DATABASE_URL, ANTHROPIC_API_KEY, CORS_ORIGINS,
# GOOGLE_CLIENT_ID, ADMIN_EMAILS, DISPATCHER, etc.
CMD ["node", "dist/index.js"]
