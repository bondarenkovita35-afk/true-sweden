-- AlterEnum
ALTER TYPE "Role" ADD VALUE 'SUPERADMIN';

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "adminNote" TEXT,
ADD COLUMN     "extraFeesSek" DOUBLE PRECISION,
ADD COLUMN     "profitSek" DOUBLE PRECISION,
ADD COLUMN     "purchaseDutySek" DOUBLE PRECISION,
ADD COLUMN     "purchaseGoodsSek" DOUBLE PRECISION,
ADD COLUMN     "purchaseShippingSek" DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "isBlocked" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "SiteSettings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "siteName" TEXT NOT NULL DEFAULT 'True Sweden',
    "contactEmail" TEXT NOT NULL DEFAULT 'info@truesweden.com',
    "serviceFeeSek" DOUBLE PRECISION NOT NULL DEFAULT 200,
    "defaultDutyRate" DOUBLE PRECISION NOT NULL DEFAULT 0.1,
    "defaultSekToUsd" DOUBLE PRECISION NOT NULL DEFAULT 0.1,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SiteSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Shop" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Shop_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Shop_isActive_sortOrder_idx" ON "Shop"("isActive", "sortOrder");
