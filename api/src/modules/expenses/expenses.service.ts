import { fail } from '../../shared/errors/app-error'
import { sumMinorUnits } from '../../shared/utils/money'
import { normalizeText } from '../../shared/utils/contact'
import type {
  ExpenseCancellation,
  ExpenseCancellationInput,
  ExpenseContext,
  ExpenseDraft,
  ExpenseStateRecord,
  RecordExpenseInput
} from './expenses.types'
import { EXPENSE_CATEGORIES, EXPENSE_SOURCES } from './expenses.types'

function assertPositiveInteger(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw fail.validation(`${label} invalide`)
  }
}

function assertNonNegativeInteger(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw fail.validation(`${label} invalide`)
  }
}

function assertReason(value: string, label: string): string {
  const reason = normalizeText(value)
  if (reason === null || reason.length < 3) {
    throw fail.validation(`${label} : motif obligatoire (3 caractères minimum)`)
  }
  return reason
}

function parseInstant(value: string, label: string): Date {
  const date = new Date(value.length === 10 ? `${value}T00:00:00.000Z` : value)
  if (Number.isNaN(date.getTime())) {
    throw fail.validation(`${label} invalide`)
  }
  if (value.length === 10 && date.toISOString().slice(0, 10) !== value) {
    throw fail.validation(`${label} invalide`)
  }
  return date
}

function normalizeReceiptUrl(value: string | undefined): string | null {
  const url = normalizeText(value)
  if (url === null) {
    return null
  }
  if (!/^(https?:\/\/|\/)/.test(url)) {
    throw fail.validation('Justificatif : URL http(s) ou chemin absolu attendu')
  }
  return url
}

export function buildExpenseDraft(
  input: RecordExpenseInput,
  context: ExpenseContext,
  now = new Date()
): ExpenseDraft {
  if (context.establishmentId === null) {
    throw fail.validation('Établissement requis pour la dépense')
  }
  if (!EXPENSE_CATEGORIES.includes(input.category)) {
    throw fail.validation('Catégorie de dépense inconnue')
  }
  if (!EXPENSE_SOURCES.includes(input.paidFrom)) {
    throw fail.validation('Source de paiement de la dépense inconnue')
  }
  assertPositiveInteger(input.amountCents, 'Montant de la dépense')

  const spentAt = parseInstant(input.spentAt, 'Date de dépense')
  if (spentAt.getTime() > now.getTime()) {
    throw fail.validation('Une dépense ne peut pas être datée dans le futur')
  }

  const note = normalizeText(input.note)
  if (input.category === 'OTHER' && note === null) {
    throw fail.validation('Une dépense de catégorie « Autre » exige une note')
  }
  if (note !== null && note.length < 3) {
    throw fail.validation('Note de dépense trop courte')
  }

  return {
    tenantId: context.tenantId,
    establishmentId: context.establishmentId,
    category: input.category,
    amountCents: input.amountCents,
    spentAt,
    paidFrom: input.paidFrom,
    note,
    receiptUrl: normalizeReceiptUrl(input.receiptUrl),
    createdByUserId: context.userId,
    createdAt: now,
    state: 'RECORDED'
  }
}

export function cancelExpense(
  expense: ExpenseStateRecord,
  input: ExpenseCancellationInput,
  actorId: string,
  now = new Date()
): ExpenseCancellation {
  if (expense.state !== 'RECORDED') {
    throw fail.transition('Seule une dépense enregistrée peut être annulée')
  }
  return {
    expenseId: expense.id,
    state: 'CANCELLED',
    reason: assertReason(input.reason, 'Annulation de dépense'),
    cancelledAt: now,
    cancelledByUserId: actorId
  }
}

export function sumCashExpensesCents(expenses: readonly ExpenseStateRecord[]): number {
  const cashExpenses = expenses.filter(
    (expense) => expense.state === 'RECORDED' && expense.paidFrom === 'CASH'
  )
  for (const expense of cashExpenses) {
    assertNonNegativeInteger(expense.amountCents, 'Montant de dépense')
  }
  return sumMinorUnits(cashExpenses.map((expense) => expense.amountCents))
}
