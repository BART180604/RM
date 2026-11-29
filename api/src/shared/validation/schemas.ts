import { z } from 'zod'
import { fail } from '../errors/app-error'

export const uuidSchema = z.uuid()
export const idempotencyKeySchema = z.string().min(8).max(128)
export const minorUnitsSchema = z.number().int().nonnegative()
export const signedMinorUnitsSchema = z.number().int()
export const quantitySchema = z.number().int().positive()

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
