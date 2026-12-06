ALTER TABLE "AuthSession" ADD COLUMN "passwordOperationId" TEXT;
CREATE TABLE "PasswordOperation" (
 "id" TEXT NOT NULL, "userId" TEXT NOT NULL, "kind" TEXT NOT NULL, "channel" TEXT NOT NULL,
 "actorId" TEXT, "credentialVersion" TEXT NOT NULL, "secretHash" TEXT, "grantHash" TEXT,
 "grantExpiresAt" TIMESTAMP(3), "attempts" INTEGER NOT NULL DEFAULT 0,
 "mailStatus" TEXT NOT NULL DEFAULT 'PENDING', "failureCode" TEXT,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "expiresAt" TIMESTAMP(3) NOT NULL,
 "acceptedAt" TIMESTAMP(3), "verifiedAt" TIMESTAMP(3), "usedAt" TIMESTAMP(3), "cancelledAt" TIMESTAMP(3),
 CONSTRAINT "PasswordOperation_pkey" PRIMARY KEY ("id"),
 CONSTRAINT "PasswordOperation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "PasswordOperation_userId_kind_createdAt_idx" ON "PasswordOperation"("userId", "kind", "createdAt");
CREATE INDEX "PasswordOperation_createdAt_idx" ON "PasswordOperation"("createdAt");
