-- AlterTable
ALTER TABLE "user_preferences" ADD COLUMN     "followed_locations" TEXT[] DEFAULT ARRAY[]::TEXT[];
