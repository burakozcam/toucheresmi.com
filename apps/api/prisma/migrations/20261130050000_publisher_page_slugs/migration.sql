-- A stored public URL survives publisher renames and logo changes.
ALTER TABLE "Publisher" ADD COLUMN "publicSlug" TEXT;
CREATE FUNCTION publisher_page_base(value TEXT) RETURNS TEXT LANGUAGE sql IMMUTABLE STRICT AS $$
 SELECT COALESCE(NULLIF(btrim(regexp_replace(lower(translate(value,
 'ÇĞİIÖŞÜçğıöşüÂâÎîÛûÉéÈèÊêÀàÁáÔôÓóÚúÑñ',
 'CGIIOSUcgiosuAaIiUuEeEeEeAaAaOoOoUuNn')), '[^a-z0-9]+', '-', 'g'), '-'), ''), 'yayinevi');
$$;
CREATE FUNCTION preserve_publisher_page_slug() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE base TEXT; candidate TEXT;
BEGIN
 IF TG_OP='UPDATE' AND NULLIF(OLD."publicSlug",'') IS NOT NULL THEN
  NEW."publicSlug"=OLD."publicSlug"; RETURN NEW;
 END IF;
 base=publisher_page_base(NEW.name);
 PERFORM pg_advisory_xact_lock(hashtext('publisher-page:' || base));
 candidate=base;
 WHILE EXISTS(SELECT 1 FROM "Publisher" WHERE "publicSlug"=candidate AND id<>NEW.id) LOOP
  candidate=candidate || '-' || NEW.id;
 END LOOP;
 NEW."publicSlug"=candidate;
 RETURN NEW;
END $$;
CREATE TRIGGER publisher_page_slug BEFORE INSERT OR UPDATE ON "Publisher"
 FOR EACH ROW EXECUTE FUNCTION preserve_publisher_page_slug();
DO $$ DECLARE publisher RECORD;
BEGIN
 FOR publisher IN SELECT id FROM "Publisher" ORDER BY "createdAt",id LOOP
  UPDATE "Publisher" SET "publicSlug"="publicSlug" WHERE id=publisher.id;
 END LOOP;
END $$;
ALTER TABLE "Publisher" ALTER COLUMN "publicSlug" SET NOT NULL;
ALTER TABLE "Publisher" ALTER COLUMN "publicSlug" SET DEFAULT '';
CREATE UNIQUE INDEX "Publisher_publicSlug_key" ON "Publisher"("publicSlug");
