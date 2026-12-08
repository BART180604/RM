import { z } from 'zod'
import { isoDateSchema } from '../../shared/validation/schemas'

export const serviceJournalQuerySchema = z
  .object({
    day: isoDateSchema
  })
  .strict()
