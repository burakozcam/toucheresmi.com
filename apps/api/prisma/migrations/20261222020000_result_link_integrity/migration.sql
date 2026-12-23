-- A profile cannot expose multiple ambiguous rows in one source.
CREATE UNIQUE INDEX "ResultStudentLink_one_profile_per_source" ON "ResultStudentLink"("kind","sourceId","profileId") WHERE "status"='LINKED';
ALTER TABLE "StudentYearIdentity" ADD CONSTRAINT "StudentYearIdentity_valid_year" CHECK ("academicYear"='legacy' OR ("academicYear" ~ '^20[0-9]{2}-20[0-9]{2}$' AND right("academicYear",4)::integer=left("academicYear",4)::integer+1));
ALTER TABLE "YksBatch" ADD CONSTRAINT "YksBatch_valid_year" CHECK ("academicYear" IS NULL OR ("academicYear" ~ '^20[0-9]{2}-20[0-9]{2}$' AND right("academicYear",4)::integer=left("academicYear",4)::integer+1));
CREATE FUNCTION prevent_link_source_delete() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_TABLE_NAME='YksBatch' THEN
  IF EXISTS(SELECT 1 FROM "ResultStudentLink" l WHERE l.kind='YKS' AND l."sourceId"=OLD.id) THEN RAISE EXCEPTION 'Linked academic source cannot be deleted'; END IF;
 ELSE
  IF EXISTS(SELECT 1 FROM "ResultStudentLink" l WHERE l.kind='LGS' AND l."sourceId"=OLD."seriesId") THEN RAISE EXCEPTION 'Linked academic source cannot be deleted'; END IF;
 END IF;
 RETURN OLD;
END $$;
CREATE TRIGGER "YksBatch_link_source_restrict" BEFORE DELETE ON "YksBatch" FOR EACH ROW EXECUTE FUNCTION prevent_link_source_delete();
CREATE TRIGGER "OpticalResult_link_source_restrict" BEFORE DELETE ON "OpticalResult" FOR EACH ROW EXECUTE FUNCTION prevent_link_source_delete();
