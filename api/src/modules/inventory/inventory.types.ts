export const STOCK_MOVEMENT_TYPES = [
  'INTAKE',
  'CONSUMPTION',
  'ADJUSTMENT',
  'LOSS',
  'INVENTORY'
] as const

export const STOCK_MOVEMENT_SOURCES = ['MANUAL', 'PHYSICAL_COUNT'] as const

export type StockMovementType = (typeof STOCK_MOVEMENT_TYPES)[number]
export type StockMovementSource = (typeof STOCK_MOVEMENT_SOURCES)[number]

export interface StockMovementInput {
  ingredientId: string
  type: StockMovementType
  quantity: number
  reason?: string
  reference?: string
}

export interface InventoryContext {
  tenantId: string
  establishmentId: string | null
  userId: string
}

export interface StockMovementDraft {
  tenantId: string
  establishmentId: string
  ingredientId: string
  type: StockMovementType
  signedQuantity: number
  reason: string | null
  reference: string | null
  source: StockMovementSource
  correctsMovementId: string | null
  actorId: string
  createdAt: Date
}

export interface PhysicalCountInput {
  ingredientId: string
  theoreticalQuantity: number
  countedQuantity: number
  reason?: string
}

export interface PhysicalCountResult {
  movement: StockMovementDraft | null
  varianceQuantity: number
  estimated: true
}

export interface RecipeLineInput {
  ingredientId: string
  quantity: number
  costPerUnitCents: number
}

export interface RecipeCost {
  totalCostCents: number
  unitCostCents: number
  yieldQuantity: number
  estimated: true
}

export interface InventoryPersistencePort {
  recordMovement(draft: StockMovementDraft): Promise<{ id: string }>
}
