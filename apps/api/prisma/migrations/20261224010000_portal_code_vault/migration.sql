-- Existing hash-only codes stay valid and are never silently rotated or reconstructed.
ALTER TABLE "StudentPortal" ADD COLUMN "codeCiphertext" TEXT;
