-- Additive only. No credentials, accounts, or historical results are changed.
ALTER TABLE "School" ADD COLUMN "capabilityOverrides" JSONB;
ALTER TABLE "AuthSession" ADD COLUMN "revokedReason" TEXT;
CREATE INDEX "AuthSession_role_revokedAt_idx" ON "AuthSession"("role", "revokedAt");
