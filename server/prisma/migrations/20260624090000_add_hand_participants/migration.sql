CREATE TABLE "hand_participants" (
    "id" TEXT NOT NULL,
    "handRecordId" TEXT NOT NULL,
    "label" VARCHAR(50) NOT NULL,
    "position" VARCHAR(10) NOT NULL,
    "order" INTEGER NOT NULL,

    CONSTRAINT "hand_participants_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "hand_opponents" ADD COLUMN "participantId" TEXT;

CREATE INDEX "hand_participants_handRecordId_idx" ON "hand_participants"("handRecordId");
CREATE UNIQUE INDEX "hand_participants_handRecordId_position_key" ON "hand_participants"("handRecordId", "position");
CREATE INDEX "hand_opponents_participantId_idx" ON "hand_opponents"("participantId");

ALTER TABLE "hand_participants" ADD CONSTRAINT "hand_participants_handRecordId_fkey"
  FOREIGN KEY ("handRecordId") REFERENCES "hand_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "hand_opponents" ADD CONSTRAINT "hand_opponents_participantId_fkey"
  FOREIGN KEY ("participantId") REFERENCES "hand_participants"("id") ON DELETE SET NULL ON UPDATE CASCADE;
