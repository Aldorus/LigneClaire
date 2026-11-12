-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "postgis";

-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "vector";

-- CreateEnum
CREATE TYPE "SourceKind" AS ENUM ('PUBLISHER', 'WIRE', 'PLATFORM', 'INSTITUTION');

-- CreateEnum
CREATE TYPE "FluxKind" AS ENUM ('RSS', 'GDELT', 'YOUTUBE', 'PODCAST_RSS', 'API', 'HTML_SCRAPE');

-- CreateEnum
CREATE TYPE "FluxStatus" AS ENUM ('IDLE', 'RUNNING', 'ERROR', 'DISABLED');

-- CreateEnum
CREATE TYPE "FluxRunStatus" AS ENUM ('SUCCESS', 'PARTIAL', 'ERROR');

-- CreateEnum
CREATE TYPE "RunTrigger" AS ENUM ('SCHEDULED', 'MANUAL');

-- CreateEnum
CREATE TYPE "MediaType" AS ENUM ('ARTICLE', 'VIDEO', 'AUDIO', 'SOCIAL', 'DOCUMENT');

-- CreateEnum
CREATE TYPE "EventSourceRole" AS ENUM ('PRIMARY', 'REPOST', 'MENTION');

-- CreateTable
CREATE TABLE "source" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "kind" "SourceKind" NOT NULL,
    "default_lang" TEXT,
    "country" TEXT,
    "system_score" DOUBLE PRECISION,
    "score_factors" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "source_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "flux" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "kind" "FluxKind" NOT NULL,
    "config" JSONB NOT NULL,
    "source_id" UUID,
    "schedule" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "status" "FluxStatus" NOT NULL DEFAULT 'IDLE',
    "last_run_at" TIMESTAMP(3),
    "last_success_at" TIMESTAMP(3),
    "next_run_at" TIMESTAMP(3),
    "last_error" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "flux_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "event" (
    "id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT,
    "dominant_media_type" "MediaType" NOT NULL,
    "first_published_at" TIMESTAMP(3) NOT NULL,
    "lang" TEXT NOT NULL,
    "places" JSONB NOT NULL DEFAULT '[]',
    "entities" JSONB NOT NULL DEFAULT '[]',
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "embedding" vector(1024),
    "dedup_key" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "event_source" (
    "id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "source_id" UUID NOT NULL,
    "flux_id" UUID NOT NULL,
    "media_type" "MediaType" NOT NULL,
    "url" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT,
    "published_at" TIMESTAMP(3) NOT NULL,
    "role" "EventSourceRole" NOT NULL DEFAULT 'REPOST',
    "raw" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "event_source_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "flux_run" (
    "id" UUID NOT NULL,
    "flux_id" UUID NOT NULL,
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" TIMESTAMP(3),
    "status" "FluxRunStatus" NOT NULL DEFAULT 'SUCCESS',
    "fetched_count" INTEGER NOT NULL DEFAULT 0,
    "events_created" INTEGER NOT NULL DEFAULT 0,
    "events_updated" INTEGER NOT NULL DEFAULT 0,
    "error" TEXT,
    "trigger" "RunTrigger" NOT NULL DEFAULT 'SCHEDULED',

    CONSTRAINT "flux_run_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "source_domain_key" ON "source"("domain");

-- CreateIndex
CREATE INDEX "flux_enabled_next_run_at_idx" ON "flux"("enabled", "next_run_at");

-- CreateIndex
CREATE INDEX "event_dedup_key_idx" ON "event"("dedup_key");

-- CreateIndex
CREATE INDEX "event_first_published_at_idx" ON "event"("first_published_at");

-- CreateIndex
CREATE INDEX "event_source_source_id_idx" ON "event_source"("source_id");

-- CreateIndex
CREATE UNIQUE INDEX "event_source_event_id_source_id_url_key" ON "event_source"("event_id", "source_id", "url");

-- CreateIndex
CREATE INDEX "flux_run_flux_id_started_at_idx" ON "flux_run"("flux_id", "started_at");

-- AddForeignKey
ALTER TABLE "flux" ADD CONSTRAINT "flux_source_id_fkey" FOREIGN KEY ("source_id") REFERENCES "source"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "event_source" ADD CONSTRAINT "event_source_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "event_source" ADD CONSTRAINT "event_source_source_id_fkey" FOREIGN KEY ("source_id") REFERENCES "source"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "event_source" ADD CONSTRAINT "event_source_flux_id_fkey" FOREIGN KEY ("flux_id") REFERENCES "flux"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "flux_run" ADD CONSTRAINT "flux_run_flux_id_fkey" FOREIGN KEY ("flux_id") REFERENCES "flux"("id") ON DELETE CASCADE ON UPDATE CASCADE;

