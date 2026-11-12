-- CreateEnum
CREATE TYPE "CoverageType" AS ENUM ('NEWS', 'FEATURE');

-- CreateEnum
CREATE TYPE "AiPolicy" AS ENUM ('UNDECLARED', 'NONE', 'ASSISTED', 'GENERATED');

-- AlterTable
ALTER TABLE "event_source" ADD COLUMN     "signals" JSONB;

-- AlterTable
ALTER TABLE "source" ADD COLUMN     "ai_policy" "AiPolicy" NOT NULL DEFAULT 'UNDECLARED',
ADD COLUMN     "ai_policy_url" TEXT,
ADD COLUMN     "coverage_type" "CoverageType" NOT NULL DEFAULT 'NEWS';

-- CreateTable
CREATE TABLE "app_setting" (
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "updated_by" TEXT,

    CONSTRAINT "app_setting_pkey" PRIMARY KEY ("key")
);
