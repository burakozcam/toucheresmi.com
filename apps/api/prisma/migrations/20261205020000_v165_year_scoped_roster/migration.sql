-- Preserve every enrollment/account/grant ID. Unknown historical periods stay explicit.
ALTER TABLE "StudentEnrollment" ADD COLUMN "academicYear" TEXT NOT NULL DEFAULT 'legacy';
ALTER TABLE "StudentGroup" ADD COLUMN "academicYear" TEXT NOT NULL DEFAULT 'legacy';
ALTER TABLE "DigitalExam" ADD COLUMN "academicYear" TEXT NOT NULL DEFAULT 'legacy', ADD COLUMN "startsAt" TIMESTAMP(3), ADD COLUMN "closesAt" TIMESTAMP(3);
ALTER TABLE "StudentDocument" ADD COLUMN "academicYear" TEXT NOT NULL DEFAULT 'legacy', ADD COLUMN "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, ADD COLUMN "audience" JSONB NOT NULL DEFAULT '{}';
ALTER TABLE "StudentDocumentAccess" ADD COLUMN "sharedAt" TIMESTAMP(3);
WITH known AS (
 SELECT e.id, MIN(r."academicYear") AS year FROM "StudentEnrollment" e
 JOIN "StudentResultAccess" a ON a."userId"=e."userId"
 JOIN "OpticalResult" r ON r.id=a."resultId" AND r."schoolId"=e."schoolId"
 WHERE r."academicYear" IS NOT NULL GROUP BY e.id HAVING COUNT(DISTINCT r."academicYear")=1
) UPDATE "StudentEnrollment" e SET "academicYear"=k.year FROM known k WHERE k.id=e.id;
UPDATE "StudentDocument" d SET "createdAt"=f."createdAt" FROM "ManagedFile" f WHERE f.id=d."fileId";
DROP INDEX "StudentEnrollment_schoolId_studentNo_key";
CREATE UNIQUE INDEX "StudentEnrollment_schoolId_academicYear_studentNo_key" ON "StudentEnrollment"("schoolId","academicYear","studentNo");
DROP INDEX "StudentGroup_schoolId_name_key";
CREATE UNIQUE INDEX "StudentGroup_schoolId_academicYear_name_key" ON "StudentGroup"("schoolId","academicYear","name");
CREATE INDEX "DigitalExam_schoolId_academicYear_createdAt_idx" ON "DigitalExam"("schoolId","academicYear","createdAt");

-- Backfill only relationships that prove one unambiguous period; retain legacy otherwise.
WITH known AS (SELECT a."examId",MIN(r."academicYear") AS year FROM "DigitalAttempt" a JOIN "OpticalResult" r ON r.id=a."resultId" WHERE r."academicYear" IS NOT NULL GROUP BY a."examId" HAVING COUNT(DISTINCT r."academicYear")=1) UPDATE "DigitalExam" e SET "academicYear"=k.year FROM known k WHERE k."examId"=e.id;
WITH known AS (SELECT m."groupId",MIN(e."academicYear") AS year FROM "StudentGroupMember" m JOIN "StudentEnrollment" e ON e.id=m."enrollmentId" GROUP BY m."groupId" HAVING COUNT(DISTINCT e."academicYear")=1 AND MIN(e."academicYear")<>'legacy') UPDATE "StudentGroup" g SET "academicYear"=k.year FROM known k WHERE k."groupId"=g.id;
WITH known AS (SELECT a."documentId",MIN(e."academicYear") AS year FROM "StudentDocumentAccess" a JOIN "StudentEnrollment" e ON e.id=a."enrollmentId" GROUP BY a."documentId" HAVING COUNT(DISTINCT e."academicYear")=1 AND MIN(e."academicYear")<>'legacy') UPDATE "StudentDocument" d SET "academicYear"=k.year FROM known k WHERE k."documentId"=d.id;
