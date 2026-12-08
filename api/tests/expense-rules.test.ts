import assert from 'node:assert/strict'
import test from 'node:test'
import { parseOrThrow } from '../src/shared/validation/schemas'
import {
  expenseCancellationSchema,
  recordExpenseSchema
} from '../src/modules/expenses/expenses.schema'
import {
  buildExpenseDraft,
  cancelExpense,
  sumCashExpensesCents
} from '../src/modules/expenses/expenses.service'
import type {
  ExpenseContext,
  ExpenseStateRecord
} from '../src/modules/expenses/expenses.types'

const TENANT_ID = '11111111-1111-4111-8111-111111111111'
const ESTABLISHMENT_ID = '22222222-2222-4222-8222-222222222222'
const USER_ID = '33333333-3333-4333-8333-333333333333'
const EXPENSE_ID = '44444444-4444-4444-8444-444444444444'
const NOW = new Date('2026-12-08T12:00:00.000Z')

const CONTEXT: ExpenseContext = {
  tenantId: TENANT_ID,
  establishmentId: ESTABLISHMENT_ID,
  userId: USER_ID
}

function expenseInput(overrides: Record<string, unknown> = {}) {
  return parseOrThrow(recordExpenseSchema, {
    category: 'INGREDIENTS',
    amountCents: 7500,
    spentAt: '2026-12-08T09:00:00.000Z',
    paidFrom: 'CASH',
    ...overrides
  })
}

function expenseRecord(overrides: Partial<ExpenseStateRecord> = {}): ExpenseStateRecord {
  return {
    id: EXPENSE_ID,
    state: 'RECORDED',
    category: 'INGREDIENTS',
    amountCents: 7500,
    paidFrom: 'CASH',
    ...overrides
  }
}

test('une dépense est enregistrée avec un montant entier et une date passée', () => {
  const draft = buildExpenseDraft(expenseInput(), CONTEXT, NOW)
  assert.equal(draft.state, 'RECORDED')
  assert.equal(draft.amountCents, 7500)
  assert.equal(draft.paidFrom, 'CASH')
  assert.equal(draft.spentAt.toISOString(), '2026-12-08T09:00:00.000Z')
  assert.equal(draft.createdByUserId, USER_ID)
  assert.equal(draft.createdAt.getTime(), NOW.getTime())
})

test('un montant nul ou décimal est refusé', () => {
  assert.throws(
    () => expenseInput({ amountCents: 0 }),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
  assert.throws(
    () => expenseInput({ amountCents: 7500.5 }),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('une dépense ne peut pas être datée dans le futur', () => {
  const input = expenseInput({ spentAt: '2027-01-01T00:00:00.000Z' })
  assert.throws(
    () => buildExpenseDraft(input, CONTEXT, NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('une date seule est interprétée en UTC', () => {
  const input = expenseInput({ spentAt: '2026-12-08' })
  const draft = buildExpenseDraft(input, CONTEXT, NOW)
  assert.equal(draft.spentAt.toISOString(), '2026-12-08T00:00:00.000Z')
})

test('une dépense « Autre » exige une note', () => {
  const withoutNote = expenseInput({ category: 'OTHER' })
  assert.throws(
    () => buildExpenseDraft(withoutNote, CONTEXT, NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )

  const withNote = expenseInput({ category: 'OTHER', note: 'Achat de gaz' })
  const draft = buildExpenseDraft(withNote, CONTEXT, NOW)
  assert.equal(draft.note, 'Achat de gaz')
})

test('un justificatif doit être une URL http(s) ou un chemin absolu', () => {
  const invalid = expenseInput({ receiptUrl: 'ftp://exemple/recu.pdf' })
  assert.throws(
    () => buildExpenseDraft(invalid, CONTEXT, NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )

  const url = buildExpenseDraft(
    expenseInput({ receiptUrl: 'https://exemple.test/recu.pdf' }),
    CONTEXT,
    NOW
  )
  assert.equal(url.receiptUrl, 'https://exemple.test/recu.pdf')

  const path = buildExpenseDraft(
    expenseInput({ receiptUrl: '/recus/2026-12.pdf' }),
    CONTEXT,
    NOW
  )
  assert.equal(path.receiptUrl, '/recus/2026-12.pdf')
})

test('une dépense annulée conserve son motif et son auteur', () => {
  const input = parseOrThrow(expenseCancellationSchema, { reason: 'Saisie en double' })
  const result = cancelExpense(expenseRecord(), input, USER_ID, NOW)
  assert.equal(result.state, 'CANCELLED')
  assert.equal(result.reason, 'Saisie en double')
  assert.equal(result.cancelledByUserId, USER_ID)
  assert.equal(result.cancelledAt.getTime(), NOW.getTime())
})

test('une dépense déjà annulée ne peut pas être réannulée', () => {
  const input = parseOrThrow(expenseCancellationSchema, { reason: 'Saisie en double' })
  assert.throws(
    () => cancelExpense(expenseRecord({ state: 'CANCELLED' }), input, USER_ID, NOW),
    (error: unknown) => (error as { code?: string }).code === 'STATE_TRANSITION_FORBIDDEN'
  )
})

test('les dépenses espèces sommées excluent les autres sources et les annulations', () => {
  const total = sumCashExpensesCents([
    expenseRecord({ amountCents: 2000 }),
    expenseRecord({ amountCents: 5000, paidFrom: 'BANK' }),
    expenseRecord({ amountCents: 3000, state: 'CANCELLED' }),
    expenseRecord({ amountCents: 700, paidFrom: 'MOBILE_MONEY' })
  ])
  assert.equal(total, 2000)
  assert.equal(Number.isInteger(total), true)
})

test('une catégorie ou une source inconnue est refusée par le schéma', () => {
  assert.throws(
    () => expenseInput({ category: 'CADEAUX' }),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
  assert.throws(
    () => expenseInput({ paidFrom: 'CRYPTO' }),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})
