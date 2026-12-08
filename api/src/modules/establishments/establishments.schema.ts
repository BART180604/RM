import { z } from 'zod'
import { phoneSchema, reasonSchema } from '../../shared/validation/schemas'
import { WEEKDAYS } from './establishments.types'

const timeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Horaire invalide (HH:MM attendu)')

const openingIntervalSchema = z
  .object({
    opensAt: timeSchema,
    closesAt: timeSchema
  })
  .strict()

const openingHoursSchema = z
  .partialRecord(z.enum(WEEKDAYS), z.array(openingIntervalSchema).min(1).max(4))
  .refine((value) => Object.keys(value).length > 0, 'Au moins un jour d ouverture est requis')

export const createEstablishmentSchema = z
  .object({
    name: z.string().trim().min(2).max(160),
    address: z.string().trim().max(300).optional(),
    phone: phoneSchema.optional(),
    taxRateBps: z.number().int().min(0).max(10000).optional(),
    openingHours: openingHoursSchema.optional()
  })
  .strict()

export const establishmentDeactivationSchema = z
  .object({
    reason: reasonSchema
  })
  .strict()
