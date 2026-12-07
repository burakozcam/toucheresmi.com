-- Additive, independent from StoreSettings; no initial public release.
CREATE TABLE "CampusSettings" (
    "id" TEXT NOT NULL DEFAULT 'main',
    "open" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "CampusSettings_pkey" PRIMARY KEY ("id")
);
