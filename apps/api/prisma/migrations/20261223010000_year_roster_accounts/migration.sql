ALTER TABLE "StudentYearIdentity" ADD COLUMN "userId" TEXT REFERENCES "User"("id") ON DELETE RESTRICT;
CREATE INDEX "StudentYearIdentity_userId_idx" ON "StudentYearIdentity"("userId");
ALTER TABLE "StudentPortal" ADD COLUMN "yearProfileId" TEXT REFERENCES "StudentYearIdentity"("id") ON DELETE RESTRICT;
CREATE TABLE "ExpectedExamRoster" (
 "id" TEXT PRIMARY KEY,"kind" TEXT NOT NULL CHECK ("kind" IN ('YKS','LGS')),"sourceId" TEXT NOT NULL,
 "schoolId" TEXT NOT NULL REFERENCES "School"("id") ON DELETE RESTRICT,"academicYear" TEXT NOT NULL,
 "members" JSONB NOT NULL CHECK (jsonb_typeof("members")='array' AND jsonb_array_length("members")<=5000),
 "version" INTEGER NOT NULL DEFAULT 1 CHECK ("version">0),"confirmedById" TEXT NOT NULL REFERENCES "User"("id") ON DELETE RESTRICT,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,
 UNIQUE("kind","sourceId")
);
CREATE INDEX "ExpectedExamRoster_schoolId_academicYear_idx" ON "ExpectedExamRoster"("schoolId","academicYear");
CREATE FUNCTION check_year_profile_account() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW."userId" IS NOT NULL AND NOT EXISTS(SELECT 1 FROM "User" u WHERE u.id=NEW."userId" AND u.role::text='STUDENT' AND u."schoolId"=NEW."schoolId") THEN RAISE EXCEPTION 'Year account institution mismatch'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER "StudentYearIdentity_account" BEFORE INSERT OR UPDATE ON "StudentYearIdentity" FOR EACH ROW EXECUTE FUNCTION check_year_profile_account();
CREATE FUNCTION check_portal_year_profile() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW."yearProfileId" IS NOT NULL AND NOT EXISTS(SELECT 1 FROM "StudentYearIdentity" p WHERE p.id=NEW."yearProfileId" AND p."schoolId"=NEW."schoolId" AND p."academicYear"=NEW."academicYear" AND p."studentNo"=NEW."studentNo") THEN RAISE EXCEPTION 'Portal year membership mismatch'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER "StudentPortal_year_profile" BEFORE INSERT OR UPDATE ON "StudentPortal" FOR EACH ROW EXECUTE FUNCTION check_portal_year_profile();
CREATE FUNCTION check_expected_roster_scope() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW.kind='YKS' AND NOT EXISTS(SELECT 1 FROM "YksBatch" b WHERE b.id=NEW."sourceId" AND b."schoolId"=NEW."schoolId" AND COALESCE(b."academicYear",result_identity_year(b."createdAt"+interval '3 hours'))=NEW."academicYear") THEN RAISE EXCEPTION 'Expected roster source mismatch'; END IF;
 IF NEW.kind='LGS' AND NOT EXISTS(SELECT 1 FROM "OpticalResult" r WHERE r."seriesId"=NEW."sourceId" AND r."schoolId"=NEW."schoolId" AND COALESCE(r."academicYear",'legacy')=NEW."academicYear") THEN RAISE EXCEPTION 'Expected roster source mismatch'; END IF;
 IF TG_OP='UPDATE' AND ((NEW.kind,NEW."sourceId",NEW."schoolId",NEW."academicYear") IS DISTINCT FROM (OLD.kind,OLD."sourceId",OLD."schoolId",OLD."academicYear") OR NEW.version<>OLD.version+1) THEN RAISE EXCEPTION 'Expected roster version mismatch'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER "ExpectedExamRoster_scope" BEFORE INSERT OR UPDATE ON "ExpectedExamRoster" FOR EACH ROW EXECUTE FUNCTION check_expected_roster_scope();
