-- ==========================================
-- FILE: backend/prisma/migrations/20261215120000_promo_codes/migration.sql
-- PURPOSE: Promo codes for events, and the discount recorded on each order.
-- ==========================================

-- AlterTable
ALTER TABLE "Order" ADD COLUMN "promoCodeId" TEXT,
ADD COLUMN "discountCents" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "PromoCode" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "percentOff" INTEGER,
    "amountOffCents" INTEGER,
    "maxUses" INTEGER,
    "usedCount" INTEGER NOT NULL DEFAULT 0,
    "perUserLimit" INTEGER DEFAULT 1,
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PromoCode_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PromoCode_eventId_code_key" ON "PromoCode"("eventId", "code");

-- CreateIndex
CREATE INDEX "PromoCode_eventId_idx" ON "PromoCode"("eventId");

-- CreateIndex
CREATE INDEX "Order_promoCodeId_userId_idx" ON "Order"("promoCodeId", "userId");

-- AddForeignKey
ALTER TABLE "PromoCode" ADD CONSTRAINT "PromoCode_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_promoCodeId_fkey" FOREIGN KEY ("promoCodeId") REFERENCES "PromoCode"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Safety nets: a code gives a percentage OR a fixed amount, never both and never neither.
ALTER TABLE "PromoCode" ADD CONSTRAINT "PromoCode_one_discount_check" CHECK (("percentOff" IS NOT NULL) <> ("amountOffCents" IS NOT NULL));
ALTER TABLE "PromoCode" ADD CONSTRAINT "PromoCode_percent_check" CHECK ("percentOff" IS NULL OR "percentOff" BETWEEN 1 AND 100);
ALTER TABLE "PromoCode" ADD CONSTRAINT "PromoCode_usedCount_check" CHECK ("usedCount" >= 0);
ALTER TABLE "Order" ADD CONSTRAINT "Order_discountCents_check" CHECK ("discountCents" >= 0);
-- ==========================================
-- END OF FILE: backend/prisma/migrations/20261215120000_promo_codes/migration.sql
-- ==========================================