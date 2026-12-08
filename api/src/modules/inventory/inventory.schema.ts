import { z } from 'zod'
import {
  minorUnitsSchema,
  nonNegativeQuantitySchema,
  quantitySchema,
  reasonSchema,
  uuidSchema
} from '../../shared/validation/schemas'
import { STOCK_MOVEMENT_TYPES } from './inventory.types'

const movementQuantitySchema = z
  .number()
  .int()
  .refine((value) => value !== 0, 'Quantité nulle')

export const stockMovementSchema = z
  .object({
    ingredientId: uuidSchema,
    type: z.enum(STOCK_MOVEMENT_TYPES),
    quantity: movementQuantitySchema,
    reason: reasonSchema.optional(),
    reference: z.string().trim().max(160).optional()
  })
  .strict()

export const physicalCountSchema = z
  .object({
    ingredientId: uuidSchema,
    theoreticalQuantity: nonNegativeQuantitySchema,
    countedQuantity: nonNegativeQuantitySchema,
    reason: reasonSchema.optional()
  })
  .strict()

const recipeLineSchema = z
  .object({
    ingredientId: uuidSchema,
    quantity: quantitySchema,
    costPerUnitCents: minorUnitsSchema
  })
  .strict()

export const recipeCostSchema = z
  .object({
    yieldQuantity: quantitySchema,
    items: z.array(recipeLineSchema).min(1).max(200)
  })
  .strict()
