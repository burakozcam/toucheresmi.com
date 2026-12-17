-- Independent YKS score profiles. No changes to any LGS coefficient or old score values.
CREATE TABLE "YksScoreProfile" (
 "id" TEXT PRIMARY KEY,"currentRevision" INTEGER NOT NULL CHECK ("currentRevision">0),
 "createdById" TEXT NOT NULL,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "YksScoreProfileRevision" (
 "id" TEXT PRIMARY KEY,"profileId" TEXT NOT NULL REFERENCES "YksScoreProfile"("id") ON DELETE RESTRICT,
 "revision" INTEGER NOT NULL CHECK ("revision">0),"spec" JSONB NOT NULL,
 "createdById" TEXT NOT NULL,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE("profileId","revision")
);
ALTER TABLE "YksEvaluation" ADD COLUMN "scoringProfileRevisionId" TEXT REFERENCES "YksScoreProfileRevision"("id") ON DELETE RESTRICT;
CREATE INDEX "YksEvaluation_scoringProfileRevisionId_idx" ON "YksEvaluation"("scoringProfileRevisionId");
CREATE TRIGGER "YksScoreProfileRevision_immutable" BEFORE UPDATE OR DELETE ON "YksScoreProfileRevision" FOR EACH ROW EXECUTE FUNCTION reject_yks_snapshot_change();
ALTER TABLE "YksScoreProfile" ADD CONSTRAINT "YksScoreProfile_current_version" FOREIGN KEY ("id","currentRevision") REFERENCES "YksScoreProfileRevision"("profileId","revision") DEFERRABLE INITIALLY DEFERRED;
CREATE FUNCTION check_yks_score_revision() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW."spec"->>'scoreType' NOT IN ('TYT','SAY','EA','SÖZ','DİL') OR NEW."spec"->>'status' NOT IN ('DRAFT','ACTIVE','ARCHIVED') OR NEW."spec"->>'formula'<>'LINEAR_NET' THEN RAISE EXCEPTION 'Invalid YKS scoring profile'; END IF;
 IF NEW."spec"->>'status'='ACTIVE' AND NEW."spec"->>'scoreType'<>'TYT' THEN RAISE EXCEPTION 'Only TYT scoring is supported'; END IF;
 IF NEW."spec"->>'scope'='PUBLISHER' AND NOT EXISTS(SELECT 1 FROM "Publisher" WHERE id=NEW."spec"->>'publisherId') THEN RAISE EXCEPTION 'YKS scoring publisher missing'; END IF;
 IF NEW."spec"->>'scope'='EXAM' AND NOT EXISTS(SELECT 1 FROM "PublishedAnswerKey" WHERE id=NEW."spec"->>'publicationId' AND "educationLevel"='HIGH' AND "examType"='TYT') THEN RAISE EXCEPTION 'YKS scoring exam must be HIGH TYT'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER "YksScoreProfileRevision_scope" BEFORE INSERT ON "YksScoreProfileRevision" FOR EACH ROW EXECUTE FUNCTION check_yks_score_revision();
CREATE FUNCTION check_yks_evaluation_score() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE s JSONB; pub TEXT;
BEGIN
 IF NEW."scoringProfileRevisionId" IS NULL THEN RETURN NEW; END IF;
 SELECT "spec" INTO s FROM "YksScoreProfileRevision" WHERE id=NEW."scoringProfileRevisionId";
 SELECT "publicationId" INTO pub FROM "YksBatch" WHERE id=NEW."batchId";
 IF s->>'status'<>'ACTIVE' OR s->>'scoreType'<>'TYT' OR s->>'scope'='EXAM' AND s->>'publicationId'<>pub OR s->>'scope'='PUBLISHER' AND NOT EXISTS(SELECT 1 FROM "PublishedAnswerKey" WHERE id=pub AND "publisherId"=s->>'publisherId') THEN RAISE EXCEPTION 'YKS scoring revision is outside evaluation scope'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER "YksEvaluation_score_scope" BEFORE INSERT ON "YksEvaluation" FOR EACH ROW EXECUTE FUNCTION check_yks_evaluation_score();
