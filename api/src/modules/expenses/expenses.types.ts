export const EXPENSE_CATEGORIES = [
  'INGREDIENTS',
  'EQUIPMENT',
  'TRANSPORT',
  'UTILITIES',
  'OTHER'
] as const

export const EXPENSE_SOURCES = ['CASH', 'MOBILE_MONEY', 'BANK'] as const

export const EXPENSE_STATES = ['RECORDED', 'CANCELLED'] as const

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number]
export type ExpenseSource = (typeof EXPENSE_SOURCES)[number]
export type ExpenseState = (typeof EXPENSE_STATES)[number]

export interface RecordExpenseInput {
  category: ExpenseCategory
  amountCents: number
  spentAt: string
  paidFrom: ExpenseSource
  note?: string
  receiptUrl?: string
}

export interface ExpenseContext {
  tenantId: string
  establishmentId: string | null
  userId: string
}

export interface ExpenseDraft {
  tenantId: string
  establishmentId: string
  category: ExpenseCategory
  amountCents: number
  spentAt: Date
  paidFrom: ExpenseSource
  note: string | null
  receiptUrl: string | null
  createdByUserId: string
  createdAt: Date
  state: 'RECORDED'
}

export interface ExpenseStateRecord {
  id: string
  state: ExpenseState
  category: ExpenseCategory
  amountCents: number
  paidFrom: ExpenseSource
}

export interface ExpenseCancellationInput {
  reason: string
}

export interface ExpenseCancellation {
  expenseId: string
  state: 'CANCELLED'
  reason: string
  cancelledAt: Date
  cancelledByUserId: string
}

export interface ExpensePersistencePort {
  create(draft: ExpenseDraft): Promise<{ id: string }>
  cancel(
    tenantId: string,
    establishmentId: string,
    expenseId: string,
    cancellation: ExpenseCancellation
  ): Promise<void>
}
