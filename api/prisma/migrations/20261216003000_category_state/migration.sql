-- AlterTable
ALTER TABLE "Category"
  ADD COLUMN "isOpen" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "closedReason" TEXT,
  ADD COLUMN "closedAt" TIMESTAMP(3);
