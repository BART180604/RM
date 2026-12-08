import { z } from 'zod'
import { reasonSchema } from '../../shared/validation/schemas'

export const createTenantSchema = z
  .object({
    name: z.string().trim().min(2).max(160),
    slug: z.string().trim().min(1).max(100),
    currency: z.enum(['XOF', 'EUR', 'USD', 'FCFA']).optional(),
    timezone: z.string().trim().min(1).max(64).optional()
  })
  .strict()

export const tenantSuspensionSchema = z
  .object({
    reason: reasonSchema
  })
  .strict()
