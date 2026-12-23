ALTER TYPE "Role" ADD VALUE 'TEACHER';
CREATE TABLE "SchoolInvitation" (
 "id" TEXT PRIMARY KEY,"schoolId" TEXT NOT NULL REFERENCES "School"("id") ON DELETE RESTRICT,
 "email" TEXT NOT NULL,"role" TEXT NOT NULL CHECK ("role" IN ('SCHOOL_ADMIN','TEACHER')),
 "academicYear" TEXT,"grade" INTEGER,"branch" TEXT,"permissions" JSONB NOT NULL,
 "tokenHash" TEXT NOT NULL UNIQUE CHECK ("tokenHash" ~ '^[a-f0-9]{64}$'),
 "createdById" TEXT NOT NULL REFERENCES "User"("id") ON DELETE RESTRICT,
 "acceptedById" TEXT REFERENCES "User"("id") ON DELETE RESTRICT,"acceptedAt" TIMESTAMP(3),"revokedAt" TIMESTAMP(3),
 "expiresAt" TIMESTAMP(3) NOT NULL,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CHECK (("role"='TEACHER' AND "academicYear" IS NOT NULL AND "grade" BETWEEN 1 AND 12 AND "branch" IS NOT NULL) OR ("role"='SCHOOL_ADMIN' AND "academicYear" IS NULL AND "grade" IS NULL AND "branch" IS NULL))
);
CREATE INDEX "SchoolInvitation_schoolId_createdAt_idx" ON "SchoolInvitation"("schoolId","createdAt");
CREATE TABLE "SchoolStaffScope" (
 "id" TEXT PRIMARY KEY,"schoolId" TEXT NOT NULL REFERENCES "School"("id") ON DELETE RESTRICT,
 "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE RESTRICT,
 "academicYear" TEXT NOT NULL,"grade" INTEGER NOT NULL CHECK ("grade" BETWEEN 1 AND 12),"branch" TEXT NOT NULL,
 "permissions" JSONB NOT NULL,"version" INTEGER NOT NULL DEFAULT 1 CHECK ("version">0),"revokedAt" TIMESTAMP(3),
 "createdById" TEXT NOT NULL REFERENCES "User"("id") ON DELETE RESTRICT,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,
 UNIQUE("schoolId","userId","academicYear","grade","branch")
);
CREATE INDEX "SchoolStaffScope_userId_revokedAt_idx" ON "SchoolStaffScope"("userId","revokedAt");
CREATE FUNCTION check_school_staff_scope() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM "User" u WHERE u.id=NEW."userId" AND u."schoolId"=NEW."schoolId" AND u.role::text='TEACHER') THEN RAISE EXCEPTION 'Teacher institution mismatch'; END IF;
 IF TG_OP='UPDATE' AND (NEW.id,NEW."schoolId",NEW."userId",NEW."academicYear",NEW.grade,NEW.branch) IS DISTINCT FROM (OLD.id,OLD."schoolId",OLD."userId",OLD."academicYear",OLD.grade,OLD.branch) THEN RAISE EXCEPTION 'Teacher scope is immutable'; END IF;
 IF TG_OP='UPDATE' AND NEW.version<>OLD.version+1 THEN RAISE EXCEPTION 'Teacher scope version mismatch'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER "SchoolStaffScope_scope" BEFORE INSERT OR UPDATE ON "SchoolStaffScope" FOR EACH ROW EXECUTE FUNCTION check_school_staff_scope();
