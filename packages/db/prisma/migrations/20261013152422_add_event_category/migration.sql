-- CreateEnum
CREATE TYPE "EventCategory" AS ENUM ('INTERNATIONAL', 'POLITIQUE', 'ECONOMIE', 'SOCIETE', 'SCIENCES_TECH', 'CULTURE', 'SPORTS', 'SANTE');

-- AlterTable
ALTER TABLE "event" ADD COLUMN     "category" "EventCategory";
