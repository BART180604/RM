-- Trace des mouvements de stock (source / contre-écriture)
ALTER TABLE "StockMovement" ADD COLUMN IF NOT EXISTS "source" TEXT NOT NULL DEFAULT 'MANUAL';
ALTER TABLE "StockMovement" ADD COLUMN IF NOT EXISTS "correctsMovementId" TEXT;
CREATE INDEX IF NOT EXISTS "StockMovement_tenantId_correctsMovementId_idx" ON "StockMovement"("tenantId", "correctsMovementId");

-- Traçabilité des plans de production (auteur / sources de suggestion)
ALTER TABLE "ProductionPlan" ADD COLUMN IF NOT EXISTS "suggestionSources" JSONB;
ALTER TABLE "ProductionPlan" ADD COLUMN IF NOT EXISTS "createdById" TEXT;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProductionPlan_createdById_fkey') THEN
    ALTER TABLE "ProductionPlan"
      ADD CONSTRAINT "ProductionPlan_createdById_fkey"
      FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
