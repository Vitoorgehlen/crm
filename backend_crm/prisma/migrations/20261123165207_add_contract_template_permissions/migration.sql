-- AlterEnum

ALTER TYPE "public"."Permission"
ADD VALUE 'CONTRACT_TEMPLATE_CREATE';

ALTER TYPE "public"."Permission"
ADD VALUE 'CONTRACT_TEMPLATE_READ';

ALTER TYPE "public"."Permission"
ADD VALUE 'CONTRACT_TEMPLATE_UPDATE';

ALTER TYPE "public"."Permission"
ADD VALUE 'CONTRACT_TEMPLATE_DELETE';


-- AlterTable

ALTER TABLE "public"."ContractTemplate"
ADD COLUMN "allowedUserIds" INTEGER[] DEFAULT ARRAY[]::INTEGER[];
