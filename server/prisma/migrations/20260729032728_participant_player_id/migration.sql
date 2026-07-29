-- AlterTable
ALTER TABLE "hand_participants" ADD COLUMN     "playerId" TEXT;

-- AlterTable
ALTER TABLE "roles" ALTER COLUMN "updatedAt" DROP DEFAULT;

-- CreateIndex
CREATE INDEX "hand_participants_playerId_idx" ON "hand_participants"("playerId");

-- AddForeignKey
ALTER TABLE "hand_participants" ADD CONSTRAINT "hand_participants_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "players"("id") ON DELETE SET NULL ON UPDATE CASCADE;
