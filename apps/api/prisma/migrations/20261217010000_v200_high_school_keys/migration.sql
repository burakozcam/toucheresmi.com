-- Additive only. Existing grade values and all historical questions/results are retained.
ALTER TABLE "PublishedAnswerKey"
  ADD COLUMN "educationLevel" TEXT NOT NULL DEFAULT 'MIDDLE',
  ADD COLUMN "examType" TEXT,
  ADD COLUMN "gradeLevels" INTEGER[] NOT NULL DEFAULT ARRAY[]::INTEGER[],
  ADD COLUMN "language" TEXT,
  ADD COLUMN "highSchoolQuestions" JSONB,
  ADD COLUMN "highSchoolDigest" TEXT;
CREATE UNIQUE INDEX "PublishedAnswerKey_highSchoolDigest_key" ON "PublishedAnswerKey"("highSchoolDigest");
CREATE INDEX "PublishedAnswerKey_educationLevel_examType_published_idx" ON "PublishedAnswerKey"("educationLevel", "examType", "published");
ALTER TABLE "PublishedAnswerKey" ADD CONSTRAINT "PublishedAnswerKey_education_scope_check" CHECK (
  ("educationLevel" = 'MIDDLE' AND "examType" IS NULL AND cardinality("gradeLevels") = 0 AND "highSchoolQuestions" IS NULL AND "highSchoolDigest" IS NULL AND "language" IS NULL)
  OR
  ("educationLevel" = 'HIGH' AND "grade" = 0 AND "showInEvaluation" = false
    AND "examType" IS NOT NULL AND "examType" IN ('LISE_GENEL','TYT','AYT','YDT')
    AND cardinality("gradeLevels") BETWEEN 1 AND 5 AND "gradeLevels" <@ ARRAY[9,10,11,12,13]
    AND array_position("gradeLevels", NULL) IS NULL
    AND "highSchoolQuestions" IS NOT NULL AND jsonb_typeof("highSchoolQuestions") = 'array'
    AND "highSchoolDigest" IS NOT NULL AND "examDate" IS NOT NULL
    AND (("examType" = 'YDT' AND "language" IS NOT NULL AND "language" IN ('İngilizce','Almanca','Fransızca','Arapça','Rusça'))
      OR ("examType" <> 'YDT' AND "language" IS NULL)))
);
-- A high-school answer key cannot become an optical evaluation key through another route.
CREATE FUNCTION reject_high_school_optical_key() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW."publicationId" IS NOT NULL AND EXISTS (
    SELECT 1 FROM "PublishedAnswerKey" WHERE id = NEW."publicationId" AND "educationLevel" = 'HIGH'
  ) THEN RAISE EXCEPTION 'High-school keys are not available for optical evaluation'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER "OpticalKey_middle_school_only" BEFORE INSERT OR UPDATE OF "publicationId" ON "OpticalKey"
FOR EACH ROW EXECUTE FUNCTION reject_high_school_optical_key();
