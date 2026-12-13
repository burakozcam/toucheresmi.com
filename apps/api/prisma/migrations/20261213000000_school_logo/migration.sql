-- Additive institution branding only. Existing data and migrations remain unchanged.
CREATE TABLE "SchoolLogo" (
    "schoolId" TEXT NOT NULL,
    "storedName" TEXT NOT NULL,
    "checksum" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "revision" TEXT NOT NULL,
    "updatedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SchoolLogo_pkey" PRIMARY KEY ("schoolId"),
    CONSTRAINT "SchoolLogo_size_check" CHECK ("size" > 0 AND "size" <= 524288),
    CONSTRAINT "SchoolLogo_dimensions_check" CHECK ("width" > 0 AND "width" <= 512 AND "height" > 0 AND "height" <= 256)
);
CREATE UNIQUE INDEX "SchoolLogo_storedName_key" ON "SchoolLogo"("storedName");
CREATE INDEX "SchoolLogo_updatedById_idx" ON "SchoolLogo"("updatedById");
ALTER TABLE "SchoolLogo" ADD CONSTRAINT "SchoolLogo_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SchoolLogo" ADD CONSTRAINT "SchoolLogo_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
