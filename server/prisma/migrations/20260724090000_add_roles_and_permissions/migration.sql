-- CreateTable
CREATE TABLE "roles" (
    "code" VARCHAR(50) NOT NULL,
    "name" VARCHAR(50) NOT NULL,
    "permissions" TEXT[] NOT NULL,
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("code")
);

-- Seed built-in roles.
INSERT INTO "roles" ("code", "name", "permissions", "isSystem")
VALUES
    ('admin', '管理员', ARRAY['players', 'hand-records', 'battle', 'share', 'settings'], true),
    ('vip', 'VIP', ARRAY['players', 'hand-records', 'battle', 'share', 'settings'], true),
    ('user', '普通用户', ARRAY['hand-records', 'settings'], true);

-- Preserve any historical custom role values before adding the foreign key.
INSERT INTO "roles" ("code", "name", "permissions", "isSystem")
SELECT DISTINCT "role", "role", ARRAY['players', 'hand-records', 'battle', 'share', 'settings'], false
FROM "users"
WHERE "role" NOT IN ('admin', 'user')
ON CONFLICT ("code") DO NOTHING;

-- Existing non-admin users receive VIP access by default.
UPDATE "users" SET "role" = 'vip' WHERE "role" = 'user';

ALTER TABLE "users" ALTER COLUMN "role" TYPE VARCHAR(50);
ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'user';

-- AddForeignKey
ALTER TABLE "users"
ADD CONSTRAINT "users_role_fkey"
FOREIGN KEY ("role") REFERENCES "roles"("code")
ON DELETE RESTRICT ON UPDATE CASCADE;
