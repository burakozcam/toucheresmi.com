-- CreateTable
CREATE TABLE "YksKeyRevision" (
    "id" TEXT NOT NULL,
    "publicationId" TEXT NOT NULL,
    "fingerprint" TEXT NOT NULL,
    "metadata" JSONB NOT NULL,
    "questions" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "YksKeyRevision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "YksStudent" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "matchToken" TEXT,
    "identityHash" TEXT,
    "name" TEXT NOT NULL,
    "studentNo" TEXT NOT NULL,
    "grade" TEXT NOT NULL,
    "branch" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "YksStudent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "YksBatch" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "publicationId" TEXT NOT NULL,
    "sourceChecksum" TEXT NOT NULL,
    "sourceCanonicalHash" TEXT NOT NULL,
    "sourcePath" TEXT NOT NULL,
    "sourceSize" INTEGER NOT NULL,
    "createdById" TEXT NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "deletedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "YksBatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "YksEvaluation" (
    "id" TEXT NOT NULL,
    "batchId" TEXT NOT NULL,
    "keyRevisionId" TEXT NOT NULL,
    "revision" INTEGER NOT NULL,
    "contextHash" TEXT NOT NULL,
    "formatVersion" TEXT NOT NULL,
    "rules" JSONB NOT NULL,
    "snapshot" JSONB NOT NULL,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "YksEvaluation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "YksKeyRevision_publicationId_fingerprint_key" ON "YksKeyRevision"("publicationId", "fingerprint");

-- CreateIndex
CREATE INDEX "YksStudent_schoolId_studentNo_idx" ON "YksStudent"("schoolId", "studentNo");

-- CreateIndex
CREATE INDEX "YksStudent_schoolId_identityHash_idx" ON "YksStudent"("schoolId", "identityHash");

-- CreateIndex
CREATE UNIQUE INDEX "YksStudent_schoolId_matchToken_key" ON "YksStudent"("schoolId", "matchToken");

-- CreateIndex
CREATE INDEX "YksBatch_schoolId_createdAt_idx" ON "YksBatch"("schoolId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "YksBatch_schoolId_publicationId_sourceCanonicalHash_key" ON "YksBatch"("schoolId", "publicationId", "sourceCanonicalHash");

-- CreateIndex
CREATE UNIQUE INDEX "YksEvaluation_batchId_revision_key" ON "YksEvaluation"("batchId", "revision");

-- AddForeignKey
ALTER TABLE "YksKeyRevision" ADD CONSTRAINT "YksKeyRevision_publicationId_fkey" FOREIGN KEY ("publicationId") REFERENCES "PublishedAnswerKey"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "YksStudent" ADD CONSTRAINT "YksStudent_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "YksBatch" ADD CONSTRAINT "YksBatch_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "YksEvaluation" ADD CONSTRAINT "YksEvaluation_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "YksBatch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "YksEvaluation" ADD CONSTRAINT "YksEvaluation_keyRevisionId_fkey" FOREIGN KEY ("keyRevisionId") REFERENCES "YksKeyRevision"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- YKS keys and evaluations are immutable, institution-scoped snapshots.
CREATE FUNCTION check_yks_revision_scope() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM "PublishedAnswerKey" WHERE id=NEW."publicationId" AND "educationLevel"='HIGH' AND "examType"='TYT') THEN
 RAISE EXCEPTION 'YKS revision requires a HIGH TYT publication'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER "YksKeyRevision_HIGH_only" BEFORE INSERT ON "YksKeyRevision" FOR EACH ROW EXECUTE FUNCTION check_yks_revision_scope();
CREATE FUNCTION check_yks_evaluation_scope() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM "YksBatch" b JOIN "YksKeyRevision" k ON k."publicationId"=b."publicationId" WHERE b.id=NEW."batchId" AND k.id=NEW."keyRevisionId") THEN
 RAISE EXCEPTION 'YKS batch/revision publication mismatch'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER "YksEvaluation_scope" BEFORE INSERT ON "YksEvaluation" FOR EACH ROW EXECUTE FUNCTION check_yks_evaluation_scope();
CREATE FUNCTION reject_yks_snapshot_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'YKS snapshots are immutable; create a new evaluation revision'; END $$;
CREATE TRIGGER "YksKeyRevision_immutable" BEFORE UPDATE OR DELETE ON "YksKeyRevision" FOR EACH ROW EXECUTE FUNCTION reject_yks_snapshot_change();
CREATE TRIGGER "YksEvaluation_immutable" BEFORE UPDATE OR DELETE ON "YksEvaluation" FOR EACH ROW EXECUTE FUNCTION reject_yks_snapshot_change();
CREATE TRIGGER "YksStudent_immutable" BEFORE UPDATE ON "YksStudent" FOR EACH ROW EXECUTE FUNCTION reject_yks_snapshot_change();
ALTER TABLE "YksEvaluation" ADD CONSTRAINT "YksEvaluation_positive_revision" CHECK (revision>0);
CREATE TRIGGER "YksBatch_HIGH_only" BEFORE INSERT ON "YksBatch" FOR EACH ROW EXECUTE FUNCTION check_yks_revision_scope();
CREATE FUNCTION check_yks_batch_immutable_source() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF (to_jsonb(NEW)-'deletedAt'-'deletedById') IS DISTINCT FROM (to_jsonb(OLD)-'deletedAt'-'deletedById') THEN RAISE EXCEPTION 'YKS source and institution are immutable'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER "YksBatch_immutable_source" BEFORE UPDATE ON "YksBatch" FOR EACH ROW EXECUTE FUNCTION check_yks_batch_immutable_source();
