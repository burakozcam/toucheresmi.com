-- Only relax the HIGH branch. Existing data, defaults and MIDDLE rules are unchanged.
ALTER TABLE "PublishedAnswerKey" DROP CONSTRAINT "PublishedAnswerKey_education_scope_check";
ALTER TABLE "PublishedAnswerKey" ADD CONSTRAINT "PublishedAnswerKey_education_scope_check" CHECK (
  ("educationLevel" = 'MIDDLE' AND "examType" IS NULL AND cardinality("gradeLevels") = 0 AND "highSchoolQuestions" IS NULL AND "highSchoolDigest" IS NULL AND "language" IS NULL)
  OR
  ("educationLevel" = 'HIGH' AND "grade" = 0 AND "showInEvaluation" = false
    AND "examType" IS NOT NULL AND "examType" IN ('LISE_GENEL','TYT','AYT','YDT')
    AND cardinality("gradeLevels") BETWEEN 1 AND 5 AND "gradeLevels" <@ ARRAY[9,10,11,12,13]
    AND array_position("gradeLevels", NULL) IS NULL
    AND "highSchoolQuestions" IS NOT NULL AND jsonb_typeof("highSchoolQuestions") = 'array'
    AND "highSchoolDigest" IS NOT NULL
    AND (("examType" = 'YDT' AND "language" IS NOT NULL AND "language" IN ('İngilizce','Almanca','Fransızca','Arapça','Rusça'))
      OR ("examType" <> 'YDT' AND "language" IS NULL)))
);
