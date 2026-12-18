-- Trace client : auteur de création et anonymisation réversible sans suppression
ALTER TABLE "Customer" ADD COLUMN     "anonymizationReason" TEXT,
ADD COLUMN     "anonymizedAt" TIMESTAMP(3),
ADD COLUMN     "anonymizedById" TEXT,
ADD COLUMN     "createdById" TEXT;

CREATE INDEX "Customer_tenantId_establishmentId_idx" ON "Customer"("tenantId", "establishmentId");

ALTER TABLE "Customer" ADD CONSTRAINT "Customer_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Customer" ADD CONSTRAINT "Customer_anonymizedById_fkey" FOREIGN KEY ("anonymizedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
