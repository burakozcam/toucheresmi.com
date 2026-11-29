ALTER TABLE "OpticalTemplate" ADD COLUMN "ownerDealerId" TEXT REFERENCES "Dealer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE INDEX "OpticalTemplate_ownerDealerId_active_idx" ON "OpticalTemplate"("ownerDealerId", "active");
