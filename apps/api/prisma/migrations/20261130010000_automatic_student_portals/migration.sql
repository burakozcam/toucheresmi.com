ALTER TABLE "School" ADD COLUMN "activeAcademicYear" TEXT;
ALTER TABLE "OpticalResult" ADD COLUMN "academicYear" TEXT;
ALTER TABLE "StudentPortal" ALTER COLUMN "codeHash" DROP NOT NULL,
 ADD COLUMN "identityKey" TEXT, ADD COLUMN "identityHash" TEXT,
 ADD COLUMN "studentName" TEXT, ADD COLUMN "disabledAt" TIMESTAMP(3);
CREATE TABLE "SchoolResultYear" (
 "id" TEXT PRIMARY KEY, "schoolId" TEXT NOT NULL REFERENCES "School"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 "academicYear" TEXT NOT NULL, "closedAt" TIMESTAMP(3), "games" TEXT[] NOT NULL DEFAULT ARRAY['bird','snake','blocks']::TEXT[]
);
CREATE UNIQUE INDEX "SchoolResultYear_schoolId_academicYear_key" ON "SchoolResultYear"("schoolId","academicYear");
CREATE TABLE "PortalMatchIssue" (
 "id" TEXT PRIMARY KEY, "schoolId" TEXT NOT NULL, "academicYear" TEXT NOT NULL,
 "resultId" TEXT NOT NULL, "studentNo" TEXT NOT NULL, "message" TEXT NOT NULL
);
CREATE UNIQUE INDEX "PortalMatchIssue_resultId_studentNo_key" ON "PortalMatchIssue"("resultId","studentNo");
CREATE INDEX "PortalMatchIssue_schoolId_academicYear_idx" ON "PortalMatchIssue"("schoolId","academicYear");
