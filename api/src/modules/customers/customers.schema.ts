import { z } from 'zod'
import {
  emailSchema,
  paginationSchema,
  phoneSchema,
  reasonSchema
} from '../../shared/validation/schemas'

const customerFields = {
  name: z.string().trim().min(1).max(120).optional(),
  phone: phoneSchema.optional(),
  email: emailSchema.optional(),
  preferences: z.string().trim().max(500).optional()
}

function hasAtLeastOneField(value: Record<string, unknown>): boolean {
  return Object.values(value).some((field) => field !== undefined)
}

export const createCustomerSchema = z
  .object(customerFields)
  .strict()
  .refine(hasAtLeastOneField, 'Au moins un champ doit être renseigné')

export const updateCustomerSchema = z
  .object(customerFields)
  .strict()
  .refine(hasAtLeastOneField, 'Au moins un champ doit être modifié')

export const customerAnonymizationSchema = z
  .object({
    reason: reasonSchema
  })
  .strict()

export const customerSearchSchema = z
  .object({
    q: z.string().trim().min(1).max(120),
    limit: paginationSchema.shape.limit
  })
  .strict()
