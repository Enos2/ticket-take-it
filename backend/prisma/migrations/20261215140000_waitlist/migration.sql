-- ==========================================
-- FILE: backend/prisma/migrations/20261215140000_waitlist/migration.sql
-- PURPOSE: Waitlist for sold-out events.
-- ==========================================

-- CreateEnum
CREATE TYPE "WaitlistStatus" AS ENUM ('WAITING', 'NOTIFIED', 'PURCHASED', 'CANCELLED', 'EXPIRED');

-- CreateTable
CREATE TABLE "WaitlistEntry" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "status" "WaitlistStatus" NOT NULL DEFAULT 'WAITING',
    "notifiedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WaitlistEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "WaitlistEntry_eventId_status_createdAt_idx" ON "WaitlistEntry"("eventId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "WaitlistEntry_userId_status_idx" ON "WaitlistEntry"("userId", "status");

-- A person can be in line for an event only once at a time. The database enforces it, so two clicks at once cannot both win.
CREATE UNIQUE INDEX "WaitlistEntry_one_active_per_user" ON "WaitlistEntry"("eventId", "userId") WHERE "status" IN ('WAITING', 'NOTIFIED');

-- AddForeignKey
ALTER TABLE "WaitlistEntry" ADD CONSTRAINT "WaitlistEntry_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WaitlistEntry" ADD CONSTRAINT "WaitlistEntry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Safety net: a sensible number of tickets.
ALTER TABLE "WaitlistEntry" ADD CONSTRAINT "WaitlistEntry_quantity_check" CHECK ("quantity" BETWEEN 1 AND 10);
-- ==========================================
-- END OF FILE: backend/prisma/migrations/20261215140000_waitlist/migration.sql
-- ==========================================