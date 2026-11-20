-- DropForeignKey
ALTER TABLE "public"."GeneratedContract" DROP CONSTRAINT "GeneratedContract_createdBy_fkey";

-- DropForeignKey
ALTER TABLE "public"."GeneratedContract" DROP CONSTRAINT "GeneratedContract_updatedBy_fkey";

-- AlterTable
ALTER TABLE "public"."ContractTemplate" ADD COLUMN     "pageMargins" JSONB;

-- AlterTable
ALTER TABLE "public"."GeneratedContract" ADD COLUMN     "pageMargins" JSONB;

-- AddForeignKey
ALTER TABLE "public"."GeneratedContract" ADD CONSTRAINT "GeneratedContract_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."GeneratedContract" ADD CONSTRAINT "GeneratedContract_updatedBy_fkey" FOREIGN KEY ("updatedBy") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
