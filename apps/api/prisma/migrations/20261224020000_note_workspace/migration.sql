-- Extend existing notes; preserve every existing administrator owner/title/body.
ALTER TABLE "AdminNote" ALTER COLUMN "ownerId" DROP NOT NULL;
ALTER TABLE "AdminNote" ADD COLUMN "portalOwnerId" TEXT,
 ADD COLUMN color TEXT NOT NULL DEFAULT '#e8efff',
 ADD COLUMN subject TEXT NOT NULL DEFAULT '',
 ADD COLUMN tags TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
 ADD COLUMN tasks JSONB NOT NULL DEFAULT '[]',
 ADD COLUMN pinned BOOLEAN NOT NULL DEFAULT false,
 ADD COLUMN "archivedAt" TIMESTAMP(3),
 ADD COLUMN "deletedAt" TIMESTAMP(3),
 ADD COLUMN version INTEGER NOT NULL DEFAULT 1,
 ADD COLUMN "sourceKey" TEXT;
ALTER TABLE "AdminNote" ADD CONSTRAINT "AdminNote_portalOwnerId_fkey" FOREIGN KEY ("portalOwnerId") REFERENCES "StudentPortal"(id) ON DELETE CASCADE ON UPDATE CASCADE,
 ADD CONSTRAINT "AdminNote_exactly_one_owner" CHECK (("ownerId" IS NULL) <> ("portalOwnerId" IS NULL));
CREATE INDEX "AdminNote_portalOwnerId_updatedAt_idx" ON "AdminNote"("portalOwnerId","updatedAt");
CREATE UNIQUE INDEX "AdminNote_ownerId_sourceKey_key" ON "AdminNote"("ownerId","sourceKey");
CREATE UNIQUE INDEX "AdminNote_portalOwnerId_sourceKey_key" ON "AdminNote"("portalOwnerId","sourceKey");
