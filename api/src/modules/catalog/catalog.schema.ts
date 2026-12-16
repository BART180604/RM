import { z } from 'zod'
import {
  minorUnitsSchema,
  reasonSchema,
  signedMinorUnitsSchema,
  uuidSchema
} from '../../shared/validation/schemas'

const modifierOptionSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    priceDeltaCents: signedMinorUnitsSchema
  })
  .strict()

const modifierGroupSchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    isRequired: z.boolean().default(false),
    minSelections: minorUnitsSchema.default(0),
    maxSelections: minorUnitsSchema.default(1),
    options: z.array(modifierOptionSchema).min(1).max(20)
  })
  .strict()

export const createProductSchema = z
  .object({
    categoryId: uuidSchema,
    name: z.string().trim().min(1).max(160),
    description: z.string().trim().max(1000).optional(),
    photoUrl: z.string().trim().max(2048).optional(),
    priceCents: minorUnitsSchema,
    costCents: minorUnitsSchema.optional(),
    prepTimeMinutes: z.number().int().min(0).max(240).optional(),
    allergens: z.string().trim().max(500).optional(),
    modifierGroups: z.array(modifierGroupSchema).max(10).default([])
  })
  .strict()

export const productAvailabilityChangeSchema = z
  .object({
    isAvailable: z.boolean(),
    reason: reasonSchema.optional()
  })
  .strict()

export const createCategorySchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    sortOrder: z.number().int().min(0).max(10000).optional()
  })
  .strict()

export const categoryClosureSchema = z
  .object({
    reason: reasonSchema
  })
  .strict()
