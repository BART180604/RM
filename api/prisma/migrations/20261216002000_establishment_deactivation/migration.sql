-- AlterTable
ALTER TABLE "Establishment"
  ADD COLUMN "deactivatedAt" TIMESTAMP(3),
  ADD COLUMN "deactivationReason" TEXT;
