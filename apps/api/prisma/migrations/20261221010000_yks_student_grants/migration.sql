-- Additive publication grants; never backfill/reassign an existing student or result.
CREATE TABLE "YksStudentGrant" (
 "id" TEXT NOT NULL, "portalId" TEXT NOT NULL, "portalVersion" INTEGER NOT NULL,
 "schoolId" TEXT NOT NULL, "batchId" TEXT NOT NULL, "studentId" TEXT NOT NULL,
 "evaluationId" TEXT NOT NULL, "expiresAt" TIMESTAMP(3) NOT NULL,
 "revokedAt" TIMESTAMP(3), "createdById" TEXT NOT NULL,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "updatedAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "YksStudentGrant_pkey" PRIMARY KEY ("id"),
 CONSTRAINT "YksStudentGrant_portalId_fkey" FOREIGN KEY ("portalId") REFERENCES "StudentPortal"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 CONSTRAINT "YksStudentGrant_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 CONSTRAINT "YksStudentGrant_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "YksBatch"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 CONSTRAINT "YksStudentGrant_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "YksStudent"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 CONSTRAINT "YksStudentGrant_evaluationId_fkey" FOREIGN KEY ("evaluationId") REFERENCES "YksEvaluation"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "YksStudentGrant_portalId_batchId_key" ON "YksStudentGrant"("portalId","batchId");
CREATE INDEX "YksStudentGrant_schoolId_expiresAt_revokedAt_idx" ON "YksStudentGrant"("schoolId","expiresAt","revokedAt");
CREATE INDEX "YksStudentGrant_studentId_batchId_idx" ON "YksStudentGrant"("studentId","batchId");
