import { z } from 'zod'
import {
  idempotencyKeySchema,
  positiveMinorUnitsSchema,
  reasonSchema,
  uuidSchema
} from '../../shared/validation/schemas'
import { PAYMENT_METHODS } from './payments.types'

const providerReferenceSchema = z.string().trim().min(3).max(160)

export const recordPaymentSchema = z
  .object({
    orderId: uuidSchema,
    method: z.enum(PAYMENT_METHODS),
    amountCents: positiveMinorUnitsSchema,
    providerReference: providerReferenceSchema.optional(),
    idempotencyKey: idempotencyKeySchema
  })
  .strict()

export const paymentConfirmationSchema = z
  .object({
    providerVerified: z.boolean(),
    providerReference: providerReferenceSchema.optional()
  })
  .strict()

export const paymentCancellationSchema = z
  .object({
    reason: reasonSchema
  })
  .strict()

export const refundSchema = z
  .object({
    paymentId: uuidSchema,
    amountCents: positiveMinorUnitsSchema,
    reason: reasonSchema,
    idempotencyKey: idempotencyKeySchema
  })
  .strict()

export const refundConfirmationSchema = z
  .object({
    providerVerified: z.boolean(),
    providerReference: providerReferenceSchema.optional()
  })
  .strict()
