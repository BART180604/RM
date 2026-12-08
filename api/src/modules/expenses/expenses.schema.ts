import { z } from 'zod'
import {
  instantSchema,
  positiveMinorUnitsSchema,
  reasonSchema
} from '../../shared/validation/schemas'
import { EXPENSE_CATEGORIES, EXPENSE_SOURCES } from './expenses.types'

export const recordExpenseSchema = z
  .object({
    category: z.enum(EXPENSE_CATEGORIES),
    amountCents: positiveMinorUnitsSchema,
    spentAt: instantSchema,
    paidFrom: z.enum(EXPENSE_SOURCES),
    note: z.string().trim().max(500).optional(),
    receiptUrl: z.string().trim().max(2048).optional()
  })
  .strict()

export const expenseCancellationSchema = z
  .object({
    reason: reasonSchema
  })
  .strict()
