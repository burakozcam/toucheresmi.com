-- Global active stays false on private institution templates, keeping older clients
-- from treating them as public formats during an application-file rollback.
ALTER TABLE "OpticalTemplate" ADD COLUMN "ownerSchoolId" TEXT;
ALTER TABLE "OpticalTemplate" ADD COLUMN "institutionEnabled" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "OpticalTemplate" ADD CONSTRAINT "OpticalTemplate_ownerSchoolId_fkey" FOREIGN KEY ("ownerSchoolId") REFERENCES "School"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE INDEX "OpticalTemplate_ownerSchoolId_institutionEnabled_idx" ON "OpticalTemplate"("ownerSchoolId", "institutionEnabled");
