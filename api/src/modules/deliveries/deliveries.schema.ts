import { z } from 'zod'
import {
  idempotencyKeySchema,
  instantSchema,
  minorUnitsSchema,
  phoneSchema,
  reasonSchema,
  uuidSchema
} from '../../shared/validation/schemas'
import { DELIVERY_PROOF_TYPES, DELIVERY_STATES } from './deliveries.types'

export const createDeliverySchema = z
  .object({
    orderId: uuidSchema,
    destination: z.string().trim().min(3).max(300),
    phone: phoneSchema.optional(),
    landmarks: z.string().trim().max(300).optional(),
    instructions: z.string().trim().max(500).optional(),
    windowStart: instantSchema.optional(),
    windowEnd: instantSchema.optional(),
    feeCents: minorUnitsSchema.optional(),
    idempotencyKey: idempotencyKeySchema
  })
  .strict()

export const assignCourierSchema = z
  .object({
    courierId: uuidSchema
  })
  .strict()

const deliveryProofSchema = z
  .object({
    type: z.enum(DELIVERY_PROOF_TYPES),
    value: z.string().trim().min(2).max(500)
  })
  .strict()

export const deliveryTransitionSchema = z
  .object({
    toState: z.enum(DELIVERY_STATES),
    note: z.string().trim().max(500).optional(),
    reason: reasonSchema.optional(),
    proof: deliveryProofSchema.optional()
  })
  .strict()
