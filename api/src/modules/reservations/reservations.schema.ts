import { z } from 'zod'
import {
  idempotencyKeySchema,
  isoDateTimeSchema,
  phoneSchema,
  reasonSchema,
  uuidSchema
} from '../../shared/validation/schemas'
import {
  MAX_COVERS,
  MAX_RESERVATION_DURATION_MINUTES,
  MIN_RESERVATION_DURATION_MINUTES,
  RESERVATION_STATES
} from './reservations.types'

export const createReservationSchema = z
  .object({
    customerId: uuidSchema.optional(),
    clientName: z.string().trim().min(2).max(120),
    phone: phoneSchema,
    reservedAt: isoDateTimeSchema,
    durationMinutes: z
      .number()
      .int()
      .min(MIN_RESERVATION_DURATION_MINUTES)
      .max(MAX_RESERVATION_DURATION_MINUTES)
      .optional(),
    covers: z.number().int().min(1).max(MAX_COVERS),
    zoneId: uuidSchema.optional(),
    preferences: z.string().trim().max(500).optional(),
    notes: z.string().trim().max(500).optional(),
    idempotencyKey: idempotencyKeySchema
  })
  .strict()

export const reservationTransitionSchema = z
  .object({
    toState: z.enum(RESERVATION_STATES),
    reason: reasonSchema.optional()
  })
  .strict()

export const reservationAssignmentSchema = z
  .object({
    tableId: uuidSchema
  })
  .strict()

export const publicReservationParamsSchema = z
  .object({
    slug: z
      .string()
      .trim()
      .min(2)
      .max(80)
      .regex(/^[a-z0-9-]+$/, 'Slug invalide')
  })
  .strict()

/** Réservation depuis le site public : pas de table, pas de client existant. */
export const publicReservationSchema = z
  .object({
    clientName: z.string().trim().min(2).max(120),
    phone: phoneSchema,
    reservedAt: isoDateTimeSchema,
    durationMinutes: z
      .number()
      .int()
      .min(MIN_RESERVATION_DURATION_MINUTES)
      .max(MAX_RESERVATION_DURATION_MINUTES)
      .optional(),
    covers: z.number().int().min(1).max(MAX_COVERS),
    preferences: z.string().trim().max(500).optional(),
    notes: z.string().trim().max(500).optional(),
    idempotencyKey: idempotencyKeySchema,
    // Champ piège : un formulaire humain le laisse vide.
    company: z.string().max(200).optional()
  })
  .strict()

export const createZoneSchema = z
  .object({
    name: z.string().trim().min(2).max(80)
  })
  .strict()

export const createTableSchema = z
  .object({
    number: z.string().trim().min(1).max(10),
    capacity: z.number().int().min(1).max(MAX_COVERS),
    zoneId: uuidSchema.optional()
  })
  .strict()
