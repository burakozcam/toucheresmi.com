-- Additive private FMT registry and explicit cross-session lineage. Old snapshots remain untouched.
CREATE TABLE "YksFormat" (id TEXT PRIMARY KEY,"schoolId" TEXT REFERENCES "School"(id) ON DELETE RESTRICT,"currentRevision" INTEGER NOT NULL CHECK("currentRevision">0),"createdById" TEXT NOT NULL,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX "YksFormat_schoolId_idx" ON "YksFormat"("schoolId");
CREATE TABLE "YksFormatRevision" (id TEXT PRIMARY KEY,"formatId" TEXT NOT NULL REFERENCES "YksFormat"(id) ON DELETE RESTRICT,revision INTEGER NOT NULL CHECK(revision>0),spec JSONB NOT NULL,"createdById" TEXT NOT NULL,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,UNIQUE("formatId",revision));
ALTER TABLE "YksFormat" ADD CONSTRAINT "YksFormat_current_version" FOREIGN KEY(id,"currentRevision") REFERENCES "YksFormatRevision"("formatId",revision) DEFERRABLE INITIALLY DEFERRED;
CREATE TRIGGER "YksFormatRevision_immutable" BEFORE UPDATE OR DELETE ON "YksFormatRevision" FOR EACH ROW EXECUTE FUNCTION reject_yks_snapshot_change();
ALTER TABLE "YksEvaluation" ADD COLUMN "formatRevisionId" TEXT REFERENCES "YksFormatRevision"(id) ON DELETE RESTRICT;
ALTER TABLE "YksEvaluation" ADD COLUMN "linkedTytEvaluationId" TEXT REFERENCES "YksEvaluation"(id) ON DELETE RESTRICT;
CREATE INDEX "YksEvaluation_formatRevisionId_idx" ON "YksEvaluation"("formatRevisionId");
CREATE INDEX "YksEvaluation_linkedTytEvaluationId_idx" ON "YksEvaluation"("linkedTytEvaluationId");
CREATE OR REPLACE FUNCTION check_yks_revision_scope() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN IF NOT EXISTS(SELECT 1 FROM "PublishedAnswerKey" WHERE id=NEW."publicationId" AND "educationLevel"='HIGH' AND "examType" IN ('TYT','AYT','YDT')) THEN RAISE EXCEPTION 'YKS requires a HIGH TYT/AYT/YDT publication'; END IF;RETURN NEW;END $$;
CREATE OR REPLACE FUNCTION check_yks_score_revision() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW.spec->>'scoreType' NOT IN ('TYT','SAY','EA','SÖZ','DİL') OR NEW.spec->>'status' NOT IN ('DRAFT','ACTIVE','ARCHIVED') OR NEW.spec->>'formula'<>'LINEAR_NET' THEN RAISE EXCEPTION 'Invalid YKS scoring profile'; END IF;
 IF NEW.spec->>'status'='ACTIVE' AND NEW.spec->>'scoreType'='DİL' THEN RAISE EXCEPTION 'DIL scoring not verified'; END IF;
 IF NEW.spec->>'scope'='PUBLISHER' AND NOT EXISTS(SELECT 1 FROM "Publisher" WHERE id=NEW.spec->>'publisherId') THEN RAISE EXCEPTION 'Publisher missing'; END IF;
 IF NEW.spec->>'scope'='EXAM' AND NOT EXISTS(SELECT 1 FROM "PublishedAnswerKey" WHERE id=NEW.spec->>'publicationId' AND "educationLevel"='HIGH' AND "examType"=CASE WHEN NEW.spec->>'scoreType'='TYT' THEN 'TYT' ELSE 'AYT' END) THEN RAISE EXCEPTION 'Scoring exam type mismatch'; END IF;
 RETURN NEW;END $$;
CREATE OR REPLACE FUNCTION check_yks_evaluation_score() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE s JSONB;pub TEXT;kind TEXT;
BEGIN
 IF NEW."scoringProfileRevisionId" IS NULL THEN RETURN NEW;END IF;
 SELECT spec INTO s FROM "YksScoreProfileRevision" WHERE id=NEW."scoringProfileRevisionId";
 SELECT b."publicationId",k.metadata->>'examType' INTO pub,kind FROM "YksBatch" b JOIN "YksKeyRevision" k ON k.id=NEW."keyRevisionId" WHERE b.id=NEW."batchId";
 IF s->>'status'<>'ACTIVE' OR (kind='TYT' AND s->>'scoreType'<>'TYT') OR (kind='AYT' AND s->>'scoreType' NOT IN ('SAY','EA','SÖZ')) OR kind='YDT' OR s->>'scope'='EXAM' AND s->>'publicationId'<>pub OR s->>'scope'='PUBLISHER' AND NOT EXISTS(SELECT 1 FROM "PublishedAnswerKey" WHERE id=pub AND "publisherId"=s->>'publisherId') THEN RAISE EXCEPTION 'Scoring revision outside evaluation scope'; END IF;RETURN NEW;END $$;
CREATE FUNCTION check_yks_format_and_link() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW."formatRevisionId" IS NOT NULL AND NOT EXISTS(SELECT 1 FROM "YksFormatRevision" r JOIN "YksFormat" f ON f.id=r."formatId" JOIN "YksBatch" b ON b.id=NEW."batchId" WHERE r.id=NEW."formatRevisionId" AND (f."schoolId" IS NULL OR f."schoolId"=b."schoolId")) THEN RAISE EXCEPTION 'FMT outside institution scope'; END IF;
 IF NEW."linkedTytEvaluationId" IS NOT NULL AND NOT EXISTS(SELECT 1 FROM "YksEvaluation" e JOIN "YksBatch" source ON source.id=e."batchId" JOIN "YksKeyRevision" k ON k.id=e."keyRevisionId" JOIN "YksBatch" target ON target.id=NEW."batchId" WHERE e.id=NEW."linkedTytEvaluationId" AND source."schoolId"=target."schoolId" AND k.metadata->>'examType'='TYT') THEN RAISE EXCEPTION 'TYT lineage outside institution/type'; END IF;RETURN NEW;END $$;
CREATE TRIGGER "YksEvaluation_format_link_scope" BEFORE INSERT ON "YksEvaluation" FOR EACH ROW EXECUTE FUNCTION check_yks_format_and_link();
CREATE FUNCTION preserve_yks_format_scope() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN IF NEW."schoolId" IS DISTINCT FROM OLD."schoolId" OR NEW."createdById"<>OLD."createdById" OR NEW.id<>OLD.id THEN RAISE EXCEPTION 'FMT institution and ownership are immutable'; END IF;RETURN NEW;END $$;
CREATE TRIGGER "YksFormat_scope_immutable" BEFORE UPDATE ON "YksFormat" FOR EACH ROW EXECUTE FUNCTION preserve_yks_format_scope();
