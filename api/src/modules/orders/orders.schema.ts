import { z } from 'zod'
import { idempotencyKeySchema, minorUnitsSchema, phoneSchema, quantitySchema, signedMinorUnitsSchema, uuidSchema } from '../../shared/validation/schemas'
import { ORDER_CHANNELS, ORDER_STATES, TRANSITION_DIMENSIONS } from './orders.types'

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

export const listOrdersQuerySchema = z
  .object({
    limit: z.coerce.number().int().min(1).max(100).default(50),
    orderState: z.enum(ORDER_STATES).optional()
  })
  .strict()

export const orderTransitionSchema = z
  .object({
    dimension: z.enum(TRANSITION_DIMENSIONS),
    toState: z.string().min(1).max(40),
    reason: z.string().min(3).max(500)
  })
  .strict()

const publicSlugSchema = z
  .string()
  .trim()
  .min(2)
  .max(80)
  .regex(/^[a-z0-9-]+$/, 'Slug invalide')

export const publicOrderParamsSchema = z.object({ slug: publicSlugSchema }).strict()

export const publicTrackingParamsSchema = z
  .object({
    slug: publicSlugSchema,
    token: z.string().min(20).max(200)
  })
  .strict()

const publicOrderLineSchema = z
  .object({
    productId: uuidSchema,
    quantity: z.number().int().min(1).max(99),
    optionIds: z.array(uuidSchema).max(20).default([]),
    instruction: z.string().trim().max(500).optional()
  })
  .strict()

/** Commande passée depuis le site public : aucun prix ni nom de plat reçu. */
export const publicOrderSchema = z
  .object({
    channel: z.enum(ORDER_CHANNELS),
    customerName: z.string().trim().min(2).max(120),
    customerPhone: phoneSchema,
    tableLabel: z.string().trim().max(40).optional(),
    deliveryAddress: z.string().trim().max(300).optional(),
    notes: z.string().trim().max(1000).optional(),
    requestedFor: isoDateTimeSchema.optional(),
    lines: z.array(publicOrderLineSchema).min(1).max(100),
    idempotencyKey: idempotencyKeySchema
  })
  .strict()
  .refine(
    (value) => value.channel !== 'PREORDER' || value.requestedFor !== undefined,
    'requestedFor requis pour une précommande'
  )
