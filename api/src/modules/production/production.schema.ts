import { z } from 'zod'
import {
  isoDateSchema,
  isoDateTimeSchema,
  minorUnitsSchema,
  nonNegativeQuantitySchema,
  quantitySchema,
  uuidSchema
} from '../../shared/validation/schemas'
import { WASTE_REASONS } from './production.types'

export const createProductionPlanSchema = z
  .object({
    productId: uuidSchema,
    serviceDate: isoDateSchema,
    serviceLabel: z.string().trim().min(1).max(80),
    targetQuantity: nonNegativeQuantitySchema,
    suggestedQuantity: nonNegativeQuantitySchema.optional(),
    suggestionSources: z.array(z.string().trim().min(1).max(160)).max(10).optional()
  })
  .strict()

export const productionPlanConfirmationSchema = z
  .object({
    targetQuantity: nonNegativeQuantitySchema
  })
  .strict()

export const recordProductionBatchSchema = z
  .object({
    planId: uuidSchema.optional(),
    productId: uuidSchema,
    producedQuantity: quantitySchema,
    preparedAt: isoDateTimeSchema,
    bestBeforeAt: isoDateTimeSchema.optional()
  })
  .strict()

export const declareWasteSchema = z
  .object({
    productId: uuidSchema,
    batchId: uuidSchema.optional(),
    quantity: quantitySchema,
    reason: z.enum(WASTE_REASONS),
    estimatedValueCents: minorUnitsSchema.optional()
  })
  .strict()
