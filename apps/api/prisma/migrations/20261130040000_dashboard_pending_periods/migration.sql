-- Keep transition time independent of unrelated record edits.
ALTER TABLE "SupportTicket" ADD COLUMN "pendingSince" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "RegistrationRequest" ADD COLUMN "pendingSince" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "PublishedAnswerKey" ADD COLUMN "pendingSince" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP;
UPDATE "RegistrationRequest" SET "pendingSince"="createdAt";
-- An old unpublished record edited later has no reliable transition timestamp.
-- Leave it unknown instead of reporting a fabricated period count.
UPDATE "PublishedAnswerKey" SET "pendingSince"=CASE WHEN NOT published AND "updatedAt">"createdAt" THEN NULL ELSE "createdAt" END;
UPDATE "SupportTicket" t SET "pendingSince"=COALESCE((
 SELECT MAX(x."createdAt") FROM (
  SELECT "createdAt",status,LAG(status) OVER (ORDER BY version) AS previous
  FROM "SupportUpdate" WHERE "ticketId"=t.id AND status IS NOT NULL
 ) x WHERE x.status<>'RESOLVED' AND x.previous='RESOLVED'
),t."createdAt");
CREATE FUNCTION track_dashboard_pending() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_TABLE_NAME='PublishedAnswerKey' THEN
  IF OLD.published AND NOT NEW.published THEN NEW."pendingSince"=CURRENT_TIMESTAMP; END IF;
 ELSIF TG_TABLE_NAME='SupportTicket' THEN
  IF OLD.status='RESOLVED' AND NEW.status<>'RESOLVED' THEN NEW."pendingSince"=CURRENT_TIMESTAMP; END IF;
 ELSE
  IF OLD.status<>'PENDING' AND NEW.status='PENDING' THEN NEW."pendingSince"=CURRENT_TIMESTAMP; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER dashboard_pending BEFORE UPDATE ON "SupportTicket" FOR EACH ROW EXECUTE FUNCTION track_dashboard_pending();
CREATE TRIGGER dashboard_pending BEFORE UPDATE ON "RegistrationRequest" FOR EACH ROW EXECUTE FUNCTION track_dashboard_pending();
CREATE TRIGGER dashboard_pending BEFORE UPDATE ON "PublishedAnswerKey" FOR EACH ROW EXECUTE FUNCTION track_dashboard_pending();
