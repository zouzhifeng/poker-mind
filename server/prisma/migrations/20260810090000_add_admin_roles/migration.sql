-- CreateTable
CREATE TABLE "admin_roles" (
    "code" VARCHAR(50) NOT NULL,
    "name" VARCHAR(50) NOT NULL,
    "permissions" TEXT[],
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "admin_roles_pkey" PRIMARY KEY ("code")
);

-- Seed the system role before linking existing accounts.
INSERT INTO "admin_roles" ("code", "name", "permissions", "isSystem", "updatedAt")
VALUES (
    'super-admin',
    '超级管理员',
    ARRAY[
        'admin:menu:dashboard',
        'admin:menu:user',
        'admin:menu:role',
        'admin:menu:admin-user',
        'admin:menu:admin-role',
        'admin:menu:ai-logs',
        'admin:user:create',
        'admin:user:update',
        'admin:user:reset-pwd',
        'admin:admin-user:create',
        'admin:admin-user:update',
        'admin:admin-user:reset-pwd',
        'admin:admin-role:create',
        'admin:admin-role:update',
        'admin:admin-role:delete',
        'admin:role:create',
        'admin:role:update',
        'admin:role:delete',
        'admin:ai-logs:view'
    ],
    true,
    CURRENT_TIMESTAMP
);

-- Link every existing backend account to the system role.
ALTER TABLE "admin_users" ADD COLUMN "roleCode" VARCHAR(50);
UPDATE "admin_users" SET "roleCode" = 'super-admin';
ALTER TABLE "admin_users" ALTER COLUMN "roleCode" SET NOT NULL;

-- Permissions now belong to roles rather than accounts.
ALTER TABLE "admin_users" DROP COLUMN "permissions";

-- CreateIndex
CREATE INDEX "admin_users_roleCode_idx" ON "admin_users"("roleCode");

-- AddForeignKey
ALTER TABLE "admin_users"
ADD CONSTRAINT "admin_users_roleCode_fkey"
FOREIGN KEY ("roleCode") REFERENCES "admin_roles"("code")
ON DELETE RESTRICT ON UPDATE CASCADE;
