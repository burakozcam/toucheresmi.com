-- Contact email is independent from the institution login identity. No account backfill.
ALTER TABLE "School" ADD COLUMN "contactEmail" TEXT;
