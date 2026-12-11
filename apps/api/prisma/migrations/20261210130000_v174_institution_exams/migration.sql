-- Private optical keys use the existing evaluation engine. Global keys remain NULL scoped.
ALTER TABLE "OpticalKey" ADD COLUMN "schoolId" TEXT;
ALTER TABLE "OpticalKey" ADD COLUMN "institutionGrade" INTEGER;
ALTER TABLE "OpticalKey" ADD COLUMN "institutionTitle" TEXT;
ALTER TABLE "OpticalKey" ADD CONSTRAINT "OpticalKey_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE INDEX "OpticalKey_schoolId_active_idx" ON "OpticalKey"("schoolId", "active");
