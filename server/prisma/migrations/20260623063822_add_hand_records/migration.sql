-- CreateTable
CREATE TABLE "hand_records" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "hand" VARCHAR(10) NOT NULL,
    "position" VARCHAR(10) NOT NULL,
    "flop" VARCHAR(10),
    "turn" VARCHAR(5),
    "river" VARCHAR(5),
    "result" TEXT,
    "potSize" VARCHAR(20),
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "hand_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hand_streets" (
    "id" TEXT NOT NULL,
    "handRecordId" TEXT NOT NULL,
    "street" VARCHAR(10) NOT NULL,
    "action" VARCHAR(20) NOT NULL,
    "betSize" VARCHAR(10),
    "order" INTEGER NOT NULL,

    CONSTRAINT "hand_streets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hand_opponents" (
    "id" TEXT NOT NULL,
    "handRecordId" TEXT NOT NULL,
    "street" VARCHAR(10) NOT NULL,
    "playerId" TEXT,
    "name" VARCHAR(100),
    "action" VARCHAR(20) NOT NULL,
    "betSize" VARCHAR(10),

    CONSTRAINT "hand_opponents_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "hand_records_userId_idx" ON "hand_records"("userId");

-- CreateIndex
CREATE INDEX "hand_records_createdAt_idx" ON "hand_records"("createdAt");

-- CreateIndex
CREATE INDEX "hand_streets_handRecordId_idx" ON "hand_streets"("handRecordId");

-- CreateIndex
CREATE INDEX "hand_opponents_handRecordId_idx" ON "hand_opponents"("handRecordId");

-- AddForeignKey
ALTER TABLE "hand_records" ADD CONSTRAINT "hand_records_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hand_streets" ADD CONSTRAINT "hand_streets_handRecordId_fkey" FOREIGN KEY ("handRecordId") REFERENCES "hand_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hand_opponents" ADD CONSTRAINT "hand_opponents_handRecordId_fkey" FOREIGN KEY ("handRecordId") REFERENCES "hand_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hand_opponents" ADD CONSTRAINT "hand_opponents_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "players"("id") ON DELETE SET NULL ON UPDATE CASCADE;
