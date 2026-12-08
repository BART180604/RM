import { z } from 'zod'
import { minorUnitsSchema, reasonSchema } from '../../shared/validation/schemas'

export const openCashSessionSchema = z
  .object({
    openingAmountCents: minorUnitsSchema
  })
  .strict()

export const closeCashSessionSchema = z
  .object({
    countedAmountCents: minorUnitsSchema,
    reason: reasonSchema.optional()
  })
  .strict()
