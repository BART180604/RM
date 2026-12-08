export const WASTE_REASONS = [
  'OVERPRODUCTION',
  'SPOILAGE',
  'PREPARATION_ERROR',
  'CUSTOMER_RETURN',
  'OTHER'
] as const

export type WasteReason = (typeof WASTE_REASONS)[number]

export interface ProductionContext {
  tenantId: string
  establishmentId: string | null
  userId: string
}

export interface CreateProductionPlanInput {
  productId: string
  serviceDate: string
  serviceLabel: string
  targetQuantity: number
  suggestedQuantity?: number
  suggestionSources?: readonly string[]
}

export interface ProductionPlanDraft {
  tenantId: string
  establishmentId: string
  productId: string
  serviceDate: Date
  serviceLabel: string
  suggestedQuantity: number | null
  suggestionSources: readonly string[]
  targetQuantity: number
  confirmedByUserId: null
  confirmedAt: null
  createdByUserId: string
  createdAt: Date
}

export interface ProductionPlanRecord {
  confirmedByUserId: string | null
  confirmedAt: Date | null
}

export interface ProductionPlanConfirmation {
  targetQuantity: number
  confirmedByUserId: string
  confirmedAt: Date
}

export interface RecordProductionBatchInput {
  planId?: string
  productId: string
  producedQuantity: number
  preparedAt: string
  bestBeforeAt?: string
}

export interface ProductionBatchDraft {
  tenantId: string
  establishmentId: string
  planId: string | null
  productId: string
  producedQuantity: number
  preparedAt: Date
  bestBeforeAt: Date | null
  producedByUserId: string
  createdAt: Date
}

export interface DeclareWasteInput {
  productId: string
  batchId?: string
  quantity: number
  reason: WasteReason
  estimatedValueCents?: number
}

export interface WasteDeclarationDraft {
  tenantId: string
  establishmentId: string
  productId: string
  batchId: string | null
  quantity: number
  reason: WasteReason
  estimatedValueCents: number | null
  declaredByUserId: string
  declaredAt: Date
}

export interface ServiceBilanInput {
  producedQuantity: number
  soldQuantity: number
  lostQuantity: number
  reservedQuantity?: number
}

export interface ServiceBilan {
  producedQuantity: number
  soldQuantity: number
  lostQuantity: number
  reservedQuantity: number
  remainingQuantity: number
  soldRateBps: number
  lossRateBps: number
  leftoverRateBps: number
  estimated: true
  resaleDecision: 'OPERATOR'
}

export interface ProductionPersistencePort {
  createPlan(draft: ProductionPlanDraft): Promise<{ id: string }>
  recordBatch(draft: ProductionBatchDraft): Promise<{ id: string }>
  declareWaste(draft: WasteDeclarationDraft): Promise<{ id: string }>
}
