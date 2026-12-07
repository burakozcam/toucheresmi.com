ALTER TABLE "User"
ADD COLUMN "formerDealerId" TEXT,
ADD COLUMN "emailVerifiedAt" TIMESTAMP(3);

CREATE TABLE "MemberRegistrationChallenge" (
  "id" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "firstName" TEXT NOT NULL,
  "lastName" TEXT NOT NULL,
  "otpDigest" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "resendAt" TIMESTAMP(3) NOT NULL,
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "verifiedAt" TIMESTAMP(3),
  "verificationGrantHash" TEXT,
  "consumedAt" TIMESTAMP(3),
  "ipHash" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "MemberRegistrationChallenge_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "MemberRegistrationChallenge_email_consumedAt_createdAt_idx"
ON "MemberRegistrationChallenge"("email", "consumedAt", "createdAt");

CREATE INDEX "MemberRegistrationChallenge_expiresAt_idx"
ON "MemberRegistrationChallenge"("expiresAt");
