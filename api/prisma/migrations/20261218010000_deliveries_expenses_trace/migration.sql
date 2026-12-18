-- Trace des livraisons : auteur, frais, clé d'idempotence et unicité par commande
CREATE TYPE "ExpenseSource" AS ENUM ('CASH', 'MOBILE_MONEY', 'BANK');
CREATE TYPE "ExpenseState" AS ENUM ('RECORDED', 'CANCELLED');

ALTER TABLE "Delivery" ADD COLUMN     "createdById" TEXT,
ADD COLUMN     "feeCents" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "idempotencyKey" TEXT;

-- Trace des dépenses : source, état et annulation motivée sans suppression
ALTER TABLE "Expense" ADD COLUMN     "cancellationReason" TEXT,
ADD COLUMN     "cancelledAt" TIMESTAMP(3),
ADD COLUMN     "cancelledById" TEXT,
ADD COLUMN     "paidFrom" "ExpenseSource" NOT NULL DEFAULT 'CASH',
ADD COLUMN     "state" "ExpenseState" NOT NULL DEFAULT 'RECORDED';

CREATE UNIQUE INDEX "Delivery_tenantId_orderId_key" ON "Delivery"("tenantId", "orderId");
CREATE UNIQUE INDEX "Delivery_tenantId_idempotencyKey_key" ON "Delivery"("tenantId", "idempotencyKey");
CREATE INDEX "Expense_tenantId_establishmentId_state_paidFrom_idx" ON "Expense"("tenantId", "establishmentId", "state", "paidFrom");

ALTER TABLE "Delivery" ADD CONSTRAINT "Delivery_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_cancelledById_fkey" FOREIGN KEY ("cancelledById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
