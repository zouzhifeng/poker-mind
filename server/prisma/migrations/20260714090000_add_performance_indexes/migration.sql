CREATE INDEX IF NOT EXISTS "players_userId_updatedAt_idx" ON "players"("userId", "updatedAt");
CREATE INDEX IF NOT EXISTS "players_userId_style_updatedAt_idx" ON "players"("userId", "style", "updatedAt");
CREATE INDEX IF NOT EXISTS "players_isPublic_updatedAt_idx" ON "players"("isPublic", "updatedAt");

CREATE INDEX IF NOT EXISTS "tags_userId_category_idx" ON "tags"("userId", "category");
CREATE INDEX IF NOT EXISTS "tags_isPreset_category_idx" ON "tags"("isPreset", "category");

CREATE INDEX IF NOT EXISTS "player_tags_tagId_idx" ON "player_tags"("tagId");

CREATE INDEX IF NOT EXISTS "favorite_players_userId_createdAt_idx" ON "favorite_players"("userId", "createdAt");

CREATE INDEX IF NOT EXISTS "hand_records_userId_createdAt_idx" ON "hand_records"("userId", "createdAt");
CREATE INDEX IF NOT EXISTS "hand_streets_handRecordId_order_idx" ON "hand_streets"("handRecordId", "order");
CREATE INDEX IF NOT EXISTS "hand_opponents_handRecordId_order_idx" ON "hand_opponents"("handRecordId", "order");
CREATE INDEX IF NOT EXISTS "hand_participants_handRecordId_order_idx" ON "hand_participants"("handRecordId", "order");
