-- AlterTable
ALTER TABLE "public"."GeneratedContract" ADD COLUMN     "allowedUserIds" INTEGER[] DEFAULT ARRAY[]::INTEGER[];
