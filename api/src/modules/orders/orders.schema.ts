import { z } from 'zod'
import { idempotencyKeySchema, minorUnitsSchema, quantitySchema, signedMinorUnitsSchema, uuidSchema } from '../../shared/validation/schemas'
import { ORDER_CHANNELS, TRANSITION_DIMENSIONS } from './orders.types'

const isoDateTimeSchema = z.string().regex(
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/,
  'Date ISO invalide'
)

const orderOptionSchema = z
  .object({
    groupName: z.string().min(1).max(80),
    optionName: z.string().min(1).max(120),
    priceDeltaCents: signedMinorUnitsSchema
  })
  .strict()

const orderLineSchema = z
  .object({
    productId: uuidSchema.optional(),
    productNameSnapshot: z.string().min(1).max(160),
    variantNameSnapshot: z.string().min(1).max(160).optional(),
    unitPriceCents: minorUnitsSchema,
    quantity: quantitySchema,
    instruction: z.string().max(500).optional(),
    options: z.array(orderOptionSchema).max(20).default([])
  })
  .strict()

export const createOrderSchema = z
  .object({
    channel: z.enum(ORDER_CHANNELS),
    requestedFor: isoDateTimeSchema.optional(),
    notes: z.string().max(1000).optional(),
    lines: z.array(orderLineSchema).min(1).max(200),
    discountCents: minorUnitsSchema.default(0),
    taxCents: minorUnitsSchema.default(0),
    tipCents: minorUnitsSchema.default(0),
    idempotencyKey: idempotencyKeySchema
  })
  .strict()

export const orderTransitionSchema = z
  .object({
    dimension: z.enum(TRANSITION_DIMENSIONS),
    toState: z.string().min(1).max(40),
    reason: z.string().min(3).max(500)
  })
  .strict()
