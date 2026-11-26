INSERT INTO "RolePermission" (
  "companyId",
  "role",
  "permission",
  "allowed"
)
SELECT
  "companyId",
  "role",
  'CONTRACT_TEMPLATE_CREATE'::"Permission",
  "allowed"
FROM "RolePermission"
WHERE "permission" = 'CONTRACT_CREATE'
ON CONFLICT ("companyId", "role", "permission")
DO UPDATE SET "allowed" = EXCLUDED."allowed";


INSERT INTO "RolePermission" (
  "companyId",
  "role",
  "permission",
  "allowed"
)
SELECT
  "companyId",
  "role",
  'CONTRACT_TEMPLATE_READ'::"Permission",
  "allowed"
FROM "RolePermission"
WHERE "permission" = 'CONTRACT_READ'
ON CONFLICT ("companyId", "role", "permission")
DO UPDATE SET "allowed" = EXCLUDED."allowed";


INSERT INTO "RolePermission" (
  "companyId",
  "role",
  "permission",
  "allowed"
)
SELECT
  "companyId",
  "role",
  'CONTRACT_TEMPLATE_UPDATE'::"Permission",
  "allowed"
FROM "RolePermission"
WHERE "permission" = 'CONTRACT_UPDATE'
ON CONFLICT ("companyId", "role", "permission")
DO UPDATE SET "allowed" = EXCLUDED."allowed";


INSERT INTO "RolePermission" (
  "companyId",
  "role",
  "permission",
  "allowed"
)
SELECT
  "companyId",
  "role",
  'CONTRACT_TEMPLATE_DELETE'::"Permission",
  "allowed"
FROM "RolePermission"
WHERE "permission" = 'CONTRACT_DELETE'
ON CONFLICT ("companyId", "role", "permission")
DO UPDATE SET "allowed" = EXCLUDED."allowed";
