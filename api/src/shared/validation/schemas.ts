import { z } from 'zod'
import { fail } from '../errors/app-error'

export const uuidSchema = z.uuid()
export const idempotencyKeySchema = z.string().min(8).max(128)
export const minorUnitsSchema = z.number().int().nonnegative()
export const positiveMinorUnitsSchema = z.number().int().positive()
export const signedMinorUnitsSchema = z.number().int()
export const quantitySchema = z.number().int().positive()
export const nonNegativeQuantitySchema = z.number().int().nonnegative()

export const reasonSchema = z.string().trim().min(3).max(500)

export const isoDateSchema = z.string().regex(
  /^\d{4}-\d{2}-\d{2}$/,
  'Date ISO invalide (AAAA-MM-JJ attendu)'
)

export const isoDateTimeSchema = z.string().regex(
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/,
  'Date ISO invalide'
)

export const emailSchema = z.email().max(254)
export const phoneSchema = z.string().trim().min(6).max(32)

export const instantSchema = z.union([isoDateSchema, isoDateTimeSchema])

export const idParamSchema = z.object({ id: uuidSchema })

export const tenantScopeSchema = z.object({
  tenantId: uuidSchema,
  establishmentId: uuidSchema.optional()
})

export const paginationSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().optional()
})

export function parseOrThrow<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input)
  if (!result.success) {
    throw fail.validation('Données invalides', result.error.flatten())
  }
  return result.data
}
