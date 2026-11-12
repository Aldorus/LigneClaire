# syntax=docker/dockerfile:1
# Image for the static frontends (web / admin), served by nginx.
# VITE_* variables are baked in at BUILD time (build-args), not at runtime.
# Build : docker build -f deploy/frontend.Dockerfile \
#   --build-arg APP=web --build-arg VITE_CORE_URL=https://api.example.com/graphql .
FROM node:22.23.4-slim AS build
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH
RUN corepack enable
WORKDIR /app
COPY . .
RUN pnpm install --frozen-lockfile
ARG APP
ARG VITE_CORE_URL=""
ARG VITE_AGGREGATOR_URL=""
ARG VITE_GOOGLE_CLIENT_ID=""
ARG VITE_POSTHOG_KEY=""
ARG VITE_POSTHOG_HOST="https://eu.i.posthog.com"
ENV VITE_CORE_URL=${VITE_CORE_URL} \
    VITE_AGGREGATOR_URL=${VITE_AGGREGATOR_URL} \
    VITE_GOOGLE_CLIENT_ID=${VITE_GOOGLE_CLIENT_ID} \
    VITE_POSTHOG_KEY=${VITE_POSTHOG_KEY} \
    VITE_POSTHOG_HOST=${VITE_POSTHOG_HOST}
RUN pnpm --filter "@ligne-claire/${APP}..." build

FROM nginx:alpine AS runtime
ARG APP
COPY --from=build /app/apps/${APP}/dist /usr/share/nginx/html
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
