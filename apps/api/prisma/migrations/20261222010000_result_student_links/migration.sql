-- Additive only: immutable academic snapshots and all 57 earlier migrations remain untouched.
ALTER TABLE "YksBatch" ADD COLUMN "academicYear" TEXT;
CREATE TABLE "StudentYearIdentity" (
 "id" TEXT PRIMARY KEY,"schoolId" TEXT NOT NULL REFERENCES "School"("id") ON DELETE RESTRICT,
 "academicYear" TEXT NOT NULL,"studentId" TEXT NOT NULL REFERENCES "YksStudent"("id") ON DELETE RESTRICT,
 "studentNo" TEXT NOT NULL,"name" TEXT NOT NULL,"nameKey" TEXT NOT NULL,"grade" TEXT NOT NULL,"branch" TEXT NOT NULL,
 "archivedAt" TIMESTAMP(3),"version" INTEGER NOT NULL DEFAULT 1 CHECK ("version">0),
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,
 UNIQUE("schoolId","academicYear","studentId"),UNIQUE("schoolId","academicYear","studentNo","nameKey")
);
CREATE INDEX "StudentYearIdentity_schoolId_academicYear_archivedAt_idx" ON "StudentYearIdentity"("schoolId","academicYear","archivedAt");
CREATE TABLE "ResultStudentLink" (
 "id" TEXT PRIMARY KEY,"schoolId" TEXT NOT NULL REFERENCES "School"("id") ON DELETE RESTRICT,"academicYear" TEXT NOT NULL,
 "kind" TEXT NOT NULL CHECK ("kind" IN ('YKS','LGS')),"sourceId" TEXT NOT NULL,"rowKey" TEXT NOT NULL,
 "status" TEXT NOT NULL CHECK ("status" IN ('LINKED','REVIEW','UNLINKED')),
 "mode" TEXT NOT NULL CHECK ("mode" IN ('AUTO','MANUAL')),
 "profileId" TEXT REFERENCES "StudentYearIdentity"("id") ON DELETE RESTRICT,
 "sourceFingerprint" TEXT NOT NULL CHECK ("sourceFingerprint" ~ '^[a-f0-9]{64}$'),
 "version" INTEGER NOT NULL DEFAULT 1 CHECK ("version">0),
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,
 CHECK (("status"='LINKED')=("profileId" IS NOT NULL)),UNIQUE("kind","sourceId","rowKey")
);
CREATE INDEX "ResultStudentLink_schoolId_academicYear_status_idx" ON "ResultStudentLink"("schoolId","academicYear","status");
CREATE TABLE "ResultStudentLinkEvent" (
 "id" TEXT PRIMARY KEY,"linkId" TEXT NOT NULL REFERENCES "ResultStudentLink"("id") ON DELETE RESTRICT,
 "schoolId" TEXT NOT NULL REFERENCES "School"("id") ON DELETE RESTRICT,"requestId" TEXT NOT NULL,"actorId" TEXT REFERENCES "User"("id") ON DELETE RESTRICT,
 "before" JSONB NOT NULL,"after" JSONB NOT NULL,"reason" TEXT NOT NULL,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE("schoolId","requestId")
);
CREATE INDEX "ResultStudentLinkEvent_linkId_createdAt_idx" ON "ResultStudentLinkEvent"("linkId","createdAt");
CREATE FUNCTION result_identity_year(stamp TIMESTAMP) RETURNS TEXT LANGUAGE SQL IMMUTABLE AS $$
 SELECT (extract(year FROM stamp)::int-CASE WHEN extract(month FROM stamp)<9 THEN 1 ELSE 0 END)::text||'-'||(extract(year FROM stamp)::int+CASE WHEN extract(month FROM stamp)<9 THEN 0 ELSE 1 END)::text
$$;
CREATE FUNCTION check_student_year_scope() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM "YksStudent" s WHERE s.id=NEW."studentId" AND s."schoolId"=NEW."schoolId") THEN RAISE EXCEPTION 'Student membership institution mismatch'; END IF;
 IF TG_OP='UPDATE' AND (NEW.id,NEW."schoolId",NEW."academicYear",NEW."studentId") IS DISTINCT FROM (OLD.id,OLD."schoolId",OLD."academicYear",OLD."studentId") THEN RAISE EXCEPTION 'Student membership scope is immutable'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER "StudentYearIdentity_scope" BEFORE INSERT OR UPDATE ON "StudentYearIdentity" FOR EACH ROW EXECUTE FUNCTION check_student_year_scope();
CREATE FUNCTION check_result_student_link() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW.kind='YKS' THEN
  IF NOT EXISTS(SELECT 1 FROM "YksBatch" b WHERE b.id=NEW."sourceId" AND b."schoolId"=NEW."schoolId" AND COALESCE(b."academicYear",result_identity_year(b."createdAt" + interval '3 hours'))=NEW."academicYear") THEN RAISE EXCEPTION 'Result link source/year mismatch'; END IF;
 ELSE
  IF NOT EXISTS(SELECT 1 FROM "OpticalResult" r WHERE r."seriesId"=NEW."sourceId" AND r."schoolId"=NEW."schoolId" AND COALESCE(r."academicYear",'legacy')=NEW."academicYear") THEN RAISE EXCEPTION 'Result link source/year mismatch'; END IF;
 END IF;
 IF NEW."profileId" IS NOT NULL AND NOT EXISTS(SELECT 1 FROM "StudentYearIdentity" p WHERE p.id=NEW."profileId" AND p."schoolId"=NEW."schoolId" AND p."academicYear"=NEW."academicYear" AND p."archivedAt" IS NULL) THEN RAISE EXCEPTION 'Result link profile/year mismatch'; END IF;
 IF TG_OP='UPDATE' AND ((NEW.id,NEW.kind,NEW."sourceId",NEW."rowKey",NEW."schoolId",NEW."academicYear") IS DISTINCT FROM (OLD.id,OLD.kind,OLD."sourceId",OLD."rowKey",OLD."schoolId",OLD."academicYear") OR NEW.version<>OLD.version+1) THEN RAISE EXCEPTION 'Result link scope/version mismatch'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER "ResultStudentLink_scope" BEFORE INSERT OR UPDATE ON "ResultStudentLink" FOR EACH ROW EXECUTE FUNCTION check_result_student_link();
CREATE TRIGGER "ResultStudentLink_no_delete" BEFORE DELETE ON "ResultStudentLink" FOR EACH ROW EXECUTE FUNCTION reject_yks_snapshot_change();
CREATE TRIGGER "ResultStudentLinkEvent_immutable" BEFORE UPDATE OR DELETE ON "ResultStudentLinkEvent" FOR EACH ROW EXECUTE FUNCTION reject_yks_snapshot_change();
CREATE FUNCTION check_result_link_event() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM "ResultStudentLink" l WHERE l.id=NEW."linkId" AND l."schoolId"=NEW."schoolId") THEN RAISE EXCEPTION 'Link event institution mismatch'; END IF; RETURN NEW; END $$;
CREATE TRIGGER "ResultStudentLinkEvent_scope" BEFORE INSERT ON "ResultStudentLinkEvent" FOR EACH ROW EXECUTE FUNCTION check_result_link_event();
