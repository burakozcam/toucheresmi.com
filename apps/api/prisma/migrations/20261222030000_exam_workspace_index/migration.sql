-- Derived private projection only. No academic snapshot or historical row is rewritten.
CREATE TABLE "ExamWorkspaceIndex" (
 "id" TEXT PRIMARY KEY,"schoolId" TEXT NOT NULL REFERENCES "School"("id") ON DELETE CASCADE,
 "keyId" TEXT NOT NULL REFERENCES "OpticalKey"("id") ON DELETE CASCADE,"digest" TEXT NOT NULL,"header" JSONB NOT NULL,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,UNIQUE("schoolId","keyId")
);
CREATE TABLE "ExamWorkspaceRow" (
 "id" TEXT PRIMARY KEY,"indexId" TEXT NOT NULL REFERENCES "ExamWorkspaceIndex"("id") ON DELETE CASCADE,
 "studentKey" TEXT NOT NULL,"name" TEXT NOT NULL,"studentNo" TEXT NOT NULL,"branch" TEXT NOT NULL,
 "nameOrder" INTEGER NOT NULL,"scoreOrder" INTEGER NOT NULL,"student" JSONB NOT NULL,"summary" JSONB NOT NULL,"ranking" JSONB NOT NULL,
 UNIQUE("indexId","studentKey")
);
CREATE INDEX "ExamWorkspaceRow_indexId_nameOrder_idx" ON "ExamWorkspaceRow"("indexId","nameOrder");
CREATE INDEX "ExamWorkspaceRow_indexId_scoreOrder_idx" ON "ExamWorkspaceRow"("indexId","scoreOrder");
CREATE INDEX "ExamWorkspaceRow_indexId_branch_idx" ON "ExamWorkspaceRow"("indexId","branch");
