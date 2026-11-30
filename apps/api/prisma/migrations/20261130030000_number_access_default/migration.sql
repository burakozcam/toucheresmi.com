-- Preserve every existing institution's explicit sharing choice.
ALTER TABLE "School" ALTER COLUMN "publicNumberLookup" SET DEFAULT true;
