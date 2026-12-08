import assert from 'node:assert/strict'
import test from 'node:test'
import { parseOrThrow } from '../src/shared/validation/schemas'
import { closeCashSessionSchema, openCashSessionSchema } from '../src/modules/cash/cash.schema'
import {
  assertNoOpenSession,
  buildCashSessionDraft,
  closeCashSession,
  computeExpectedCashCents
} from '../src/modules/cash/cash.service'
import type { CashContext, CashSessionRecord } from '../src/modules/cash/cash.types'

const TENANT_ID = '11111111-1111-4111-8111-111111111111'
const ESTABLISHMENT_ID = '22222222-2222-4222-8222-222222222222'
const USER_ID = '33333333-3333-4333-8333-333333333333'
const SESSION_ID = '44444444-4444-4444-8444-444444444444'
const NOW = new Date('2026-12-08T18:00:00.000Z')

const CONTEXT: CashContext = {
  tenantId: TENANT_ID,
  establishmentId: ESTABLISHMENT_ID,
  userId: USER_ID
}

function openingInput(overrides: Record<string, unknown> = {}) {
  return parseOrThrow(openCashSessionSchema, { openingAmountCents: 20000, ...overrides })
}

function sessionRecord(overrides: Partial<CashSessionRecord> = {}): CashSessionRecord {
  return {
    id: SESSION_ID,
    status: 'OPEN',
    openingAmountCents: 20000,
    openedAt: new Date('2026-12-08T08:00:00.000Z'),
    closedAt: null,
    ...overrides
  }
}

test('une session de caisse exige un établissement et un fond entier', () => {
  const draft = buildCashSessionDraft(openingInput(), CONTEXT, NOW)
  assert.equal(draft.openingAmountCents, 20000)
  assert.equal(draft.status, 'OPEN')
  assert.equal(draft.openedByUserId, USER_ID)

  assert.throws(
    () => buildCashSessionDraft(openingInput(), { ...CONTEXT, establishmentId: null }, NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
  assert.throws(
    () => openingInput({ openingAmountCents: 20000.5 }),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('deux sessions ouvertes sont refusées', () => {
  assert.throws(
    () => assertNoOpenSession([sessionRecord()]),
    (error: unknown) => (error as { code?: string }).code === 'CONFLICT'
  )
  assert.doesNotThrow(() => assertNoOpenSession([sessionRecord({ status: 'CLOSED' })]))
})

test('le solde théorique reste un entier et se calcule sans flottant', () => {
  const expected = computeExpectedCashCents({
    openingAmountCents: 20000,
    confirmedCashPaymentsCents: 14500,
    confirmedCashRefundsCents: 500,
    cashExpensesCents: 2000
  })
  assert.equal(expected, 32000)
  assert.equal(Number.isInteger(expected), true)
})

test('un solde théorique négatif est refusé', () => {
  assert.throws(
    () =>
      computeExpectedCashCents({
        openingAmountCents: 1000,
        confirmedCashPaymentsCents: 0,
        confirmedCashRefundsCents: 5000,
        cashExpensesCents: 0
      }),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('un écart de caisse sans motif est refusé', () => {
  const input = parseOrThrow(closeCashSessionSchema, { countedAmountCents: 31500 })
  assert.throws(
    () => closeCashSession(sessionRecord(), 32000, input, USER_ID, NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('un écart de caisse motivé reste visible dans la clôture', () => {
  const input = parseOrThrow(closeCashSessionSchema, {
    countedAmountCents: 31500,
    reason: 'Monnaie rendue en trop'
  })
  const closure = closeCashSession(sessionRecord(), 32000, input, USER_ID, NOW)
  assert.equal(closure.expectedAmountCents, 32000)
  assert.equal(closure.countedAmountCents, 31500)
  assert.equal(closure.varianceCents, -500)
  assert.equal(closure.varianceReason, 'Monnaie rendue en trop')
  assert.equal(closure.status, 'CLOSED')
  assert.equal(closure.closedAt.getTime(), NOW.getTime())
})

test('une clôture sans écart ne réclame pas de motif', () => {
  const input = parseOrThrow(closeCashSessionSchema, { countedAmountCents: 32000 })
  const closure = closeCashSession(sessionRecord(), 32000, input, USER_ID, NOW)
  assert.equal(closure.varianceCents, 0)
  assert.equal(closure.varianceReason, null)
})

test('une session déjà clôturée ne peut pas être reclôturée', () => {
  const input = parseOrThrow(closeCashSessionSchema, { countedAmountCents: 32000 })
  assert.throws(
    () =>
      closeCashSession(
        sessionRecord({ status: 'CLOSED', closedAt: NOW }),
        32000,
        input,
        USER_ID,
        NOW
      ),
    (error: unknown) => (error as { code?: string }).code === 'STATE_TRANSITION_FORBIDDEN'
  )
})
