-- ==========================================
-- FILE: backend/prisma/migrations/20261219100000_vat_invoicing/migration.sql
-- PURPOSE: VAT settings for organisers, and the VAT kept on each order line for receipts and tax reports.
-- ==========================================

-- AlterTable
ALTER TABLE "SellerProfile" ADD COLUMN "kraPin" TEXT,
ADD COLUMN "vatRegistered" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "vatRateBps" INTEGER NOT NULL DEFAULT 1600;

-- AlterTable
ALTER TABLE "OrderItem" ADD COLUMN "vatBps" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "vatCents" INTEGER NOT NULL DEFAULT 0;

-- Safety nets: a VAT-registered organiser always has a tax PIN, rates are sensible, and VAT never exceeds the amount it is inside.
ALTER TABLE "SellerProfile" ADD CONSTRAINT "SellerProfile_vat_pin_check" CHECK (NOT "vatRegistered" OR "kraPin" IS NOT NULL);
ALTER TABLE "SellerProfile" ADD CONSTRAINT "SellerProfile_vatRate_check" CHECK ("vatRateBps" BETWEEN 0 AND 5000);
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_vat_check" CHECK ("vatBps" BETWEEN 0 AND 5000 AND "vatCents" >= 0 AND "vatCents" <= "subtotalCents");
-- ==========================================
-- END OF FILE: backend/prisma/migrations/20261219100000_vat_invoicing/migration.sql
-- ==========================================