-- CreateTable
CREATE TABLE "hidden_preset_tags" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tagId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "hidden_preset_tags_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "hidden_preset_tags_userId_idx" ON "hidden_preset_tags"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "hidden_preset_tags_userId_tagId_key" ON "hidden_preset_tags"("userId", "tagId");

-- AddForeignKey
ALTER TABLE "hidden_preset_tags" ADD CONSTRAINT "hidden_preset_tags_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hidden_preset_tags" ADD CONSTRAINT "hidden_preset_tags_tagId_fkey" FOREIGN KEY ("tagId") REFERENCES "tags"("id") ON DELETE CASCADE ON UPDATE CASCADE;
