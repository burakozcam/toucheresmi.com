-- Extend the existing HIGH-only boundary to explicitly defined general high-school exams.
-- Existing evaluation snapshots/student IDs remain immutable and are never backfilled.
CREATE OR REPLACE FUNCTION check_yks_revision_scope() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM "PublishedAnswerKey" WHERE id=NEW."publicationId" AND "educationLevel"='HIGH' AND "examType" IN ('TYT','AYT','YDT','LISE_GENEL')) THEN
  RAISE EXCEPTION 'YKS/high-school source requires a supported HIGH publication';
 END IF;
 RETURN NEW;
END $$;
CREATE FUNCTION check_general_high_school_rule() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF EXISTS(SELECT 1 FROM "YksKeyRevision" WHERE id=NEW."keyRevisionId" AND metadata->>'examType'='LISE_GENEL') THEN
  IF NEW."scoringProfileRevisionId" IS NOT NULL OR NEW."linkedTytEvaluationId" IS NOT NULL THEN RAISE EXCEPTION 'General high-school cannot use YKS scoring or TYT links'; END IF;
  IF jsonb_typeof(NEW.snapshot->'profile'->'wrongPenalty') IS DISTINCT FROM 'number' OR (NEW.snapshot->'profile'->>'wrongPenalty')::numeric NOT BETWEEN 0 AND 10 OR trunc((NEW.snapshot->'profile'->>'wrongPenalty')::numeric)<>(NEW.snapshot->'profile'->>'wrongPenalty')::numeric THEN RAISE EXCEPTION 'General high-school requires an explicit valid net rule'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER "YksEvaluation_general_rule" BEFORE INSERT ON "YksEvaluation" FOR EACH ROW EXECUTE FUNCTION check_general_high_school_rule();
CREATE FUNCTION check_yks_student_grant_scope() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM "StudentPortal" p JOIN "YksStudent" s ON s."schoolId"=p."schoolId" JOIN "YksBatch" b ON b."schoolId"=p."schoolId" JOIN "YksEvaluation" e ON e."batchId"=b.id WHERE p.id=NEW."portalId" AND s.id=NEW."studentId" AND b.id=NEW."batchId" AND e.id=NEW."evaluationId" AND p."schoolId"=NEW."schoolId") THEN RAISE EXCEPTION 'Student grant institution/source scope mismatch'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER "YksStudentGrant_scope" BEFORE INSERT OR UPDATE ON "YksStudentGrant" FOR EACH ROW EXECUTE FUNCTION check_yks_student_grant_scope();
