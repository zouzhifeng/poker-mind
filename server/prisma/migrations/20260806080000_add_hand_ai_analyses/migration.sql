-- CreateTable
CREATE TABLE "hand_ai_analyses" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "handRecordId" TEXT NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'pending',
    "inputHash" VARCHAR(64) NOT NULL,
    "provider" VARCHAR(30) NOT NULL,
    "model" VARCHAR(100) NOT NULL,
    "promptVersion" VARCHAR(20) NOT NULL DEFAULT 'v1',
    "result" JSONB,
    "markdown" TEXT,
    "error" TEXT,
    "durationMs" INTEGER,
    "inputTokens" INTEGER,
    "outputTokens" INTEGER,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "hand_ai_analyses_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "hand_ai_analyses_handRecordId_inputHash_key" ON "hand_ai_analyses"("handRecordId", "inputHash");
CREATE INDEX "hand_ai_analyses_userId_status_idx" ON "hand_ai_analyses"("userId", "status");
CREATE INDEX "hand_ai_analyses_handRecordId_createdAt_idx" ON "hand_ai_analyses"("handRecordId", "createdAt");
CREATE INDEX "hand_ai_analyses_status_createdAt_idx" ON "hand_ai_analyses"("status", "createdAt");

ALTER TABLE "hand_ai_analyses" ADD CONSTRAINT "hand_ai_analyses_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "hand_ai_analyses" ADD CONSTRAINT "hand_ai_analyses_handRecordId_fkey" FOREIGN KEY ("handRecordId") REFERENCES "hand_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;
