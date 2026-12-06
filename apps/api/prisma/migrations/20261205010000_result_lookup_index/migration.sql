-- Supports exam-wide report metadata lookup in chronological order.
CREATE INDEX "OpticalResult_keyId_createdAt_idx" ON "OpticalResult"("keyId", "createdAt");
