ALTER TABLE "hand_records"
ADD COLUMN "playerId" TEXT;

CREATE INDEX "hand_records_playerId_idx"
ON "hand_records"("playerId");

CREATE INDEX "hand_records_userId_playerId_createdAt_idx"
ON "hand_records"("userId", "playerId", "createdAt");

ALTER TABLE "hand_records"
ADD CONSTRAINT "hand_records_playerId_fkey"
FOREIGN KEY ("playerId") REFERENCES "players"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
