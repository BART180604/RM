import { z } from 'zod'
import {
  emailSchema,
  phoneSchema,
  reasonSchema,
  uuidSchema
} from '../../shared/validation/schemas'
import { ASSIGNABLE_ROLES } from './users.types'

function hasAtLeastOneField(value: Record<string, unknown>): boolean {
  return Object.values(value).some((field) => field !== undefined)
}

export const inviteUserSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    email: emailSchema.optional(),
    phone: phoneSchema.optional(),
    role: z.enum(ASSIGNABLE_ROLES),
    establishmentId: uuidSchema.optional()
  })
  .strict()

export const membershipActionSchema = z
  .object({
    reason: reasonSchema
  })
  .strict()

export const membershipRoleChangeSchema = z
  .object({
    role: z.enum(ASSIGNABLE_ROLES),
    reason: reasonSchema
  })
  .strict()

export const userProfileUpdateSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    email: emailSchema.optional(),
    phone: phoneSchema.optional()
  })
  .strict()
  .refine(hasAtLeastOneField, 'Au moins un champ doit être modifié')
