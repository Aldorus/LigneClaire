-- AlterTable
ALTER TABLE "event" ADD COLUMN     "key_facts" JSONB NOT NULL DEFAULT '[]';
