DROP INDEX "OpticalResult_original_upload_key";
CREATE UNIQUE INDEX "OpticalResult_original_upload_key"
 ON "OpticalResult"("schoolId", "keyId", "templateId", "uploadChecksum", COALESCE("academicYear", ''))
 WHERE "supersedesId" IS NULL AND "uploadChecksum" IS NOT NULL;
