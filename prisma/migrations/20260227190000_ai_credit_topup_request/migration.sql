-- CreateEnum
CREATE TYPE "AiTopUpStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateTable
CREATE TABLE "AiCreditTopUpRequest" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "pack" TEXT NOT NULL,
    "credits" INTEGER NOT NULL,
    "amountUsd" DOUBLE PRECISION NOT NULL,
    "txRef" TEXT,
    "comment" TEXT,
    "status" "AiTopUpStatus" NOT NULL DEFAULT 'PENDING',
    "processedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AiCreditTopUpRequest_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "AiCreditTopUpRequest" ADD CONSTRAINT "AiCreditTopUpRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateIndex
CREATE INDEX "AiCreditTopUpRequest_status_createdAt_idx" ON "AiCreditTopUpRequest"("status", "createdAt");

-- CreateIndex
CREATE INDEX "AiCreditTopUpRequest_userId_createdAt_idx" ON "AiCreditTopUpRequest"("userId", "createdAt");
