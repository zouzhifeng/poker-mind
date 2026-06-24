ALTER TABLE "hand_opponents" ADD COLUMN "order" INTEGER NOT NULL DEFAULT 0;

-- Existing records did not retain a shared action order. Put them after the
-- recorded hero action while all new records receive an explicit sequence.
UPDATE "hand_opponents" SET "order" = 1000 WHERE "order" = 0;
