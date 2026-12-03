-- ==========================================
-- FILE: backend/prisma/migrations/20261126120000_refund_requests/migration.sql
-- PURPOSE: Adds refund requests, and the organiser's setting for refunds buyers can make themselves.
-- ==========================================

-- CreateEnum
CREATE TYPE "RefundRequestStatus" AS ENUM ('PENDING', 'APPROVED', 'DECLINED', 'CANCELLED');

-- AlterTable
ALTER TABLE "Event" ADD COLUMN "selfRefundHours" INTEGER;

-- CreateTable
CREATE TABLE "RefundRequest" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "status" "RefundRequestStatus" NOT NULL DEFAULT 'PENDING',
    "decidedById" TEXT,
    "decidedAt" TIMESTAMP(3),
    "decisionNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RefundRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "RefundRequest_eventId_status_idx" ON "RefundRequest"("eventId", "status");

-- CreateIndex
CREATE INDEX "RefundRequest_userId_idx" ON "RefundRequest"("userId");

-- CreateIndex
CREATE INDEX "RefundRequest_orderId_idx" ON "RefundRequest"("orderId");

-- An order can only have ONE open request at a time. The database enforces it, so two clicks at once cannot both win.
CREATE UNIQUE INDEX "RefundRequest_one_pending_per_order" ON "RefundRequest"("orderId") WHERE "status" = 'PENDING';

-- AddForeignKey
ALTER TABLE "RefundRequest" ADD CONSTRAINT "RefundRequest_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RefundRequest" ADD CONSTRAINT "RefundRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RefundRequest" ADD CONSTRAINT "RefundRequest_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Safety net: a sensible window (0 hours up to 30 days), or empty.
ALTER TABLE "Event" ADD CONSTRAINT "Event_selfRefundHours_check" CHECK ("selfRefundHours" IS NULL OR "selfRefundHours" BETWEEN 0 AND 720);
-- ==========================================
-- END OF FILE: backend/prisma/migrations/20261126120000_refund_requests/migration.sql
-- ==========================================