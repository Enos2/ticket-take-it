-- ==========================================
-- FILE: backend/prisma/migrations/20261218100000_account_security/migration.sql
-- PURPOSE: Sign-in lockout, two-factor authentication with recovery codes, and device details on sessions.
-- ==========================================

-- AlterTable
ALTER TABLE "User" ADD COLUMN "failedLoginCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "lastFailedLoginAt" TIMESTAMP(3),
ADD COLUMN "lockedUntil" TIMESTAMP(3),
ADD COLUMN "twoFactorEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "twoFactorSecret" TEXT,
ADD COLUMN "twoFactorLastStep" INTEGER;

-- AlterTable
ALTER TABLE "RefreshToken" ADD COLUMN "userAgent" TEXT,
ADD COLUMN "ip" TEXT;

-- CreateTable
CREATE TABLE "RecoveryCode" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RecoveryCode_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "RecoveryCode_userId_codeHash_key" ON "RecoveryCode"("userId", "codeHash");

-- AddForeignKey
ALTER TABLE "RecoveryCode" ADD CONSTRAINT "RecoveryCode_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Safety net: two-factor can only be on when a secret exists.
ALTER TABLE "User" ADD CONSTRAINT "User_twoFactor_check" CHECK ("twoFactorEnabled" = false OR "twoFactorSecret" IS NOT NULL);
-- ==========================================
-- END OF FILE: backend/prisma/migrations/20261218100000_account_security/migration.sql
-- ==========================================