import assert from 'node:assert/strict'
import test from 'node:test'
import { parseOrThrow } from '../src/shared/validation/schemas'
import {
  paymentCancellationSchema,
  paymentConfirmationSchema,
  recordPaymentSchema,
  refundConfirmationSchema,
  refundSchema
} from '../src/modules/payments/payments.schema'
import {
  assertPaymentAllocation,
  buildPaymentDraft,
  buildRefundDraft,
  cancelPendingPayment,
  confirmPayment,
  confirmRefund,
  remainingDueCents
} from '../src/modules/payments/payments.service'
import type {
  PaymentContext,
  PaymentStateRecord,
  RefundStateRecord
} from '../src/modules/payments/payments.types'

const TENANT_ID = '11111111-1111-4111-8111-111111111111'
const ESTABLISHMENT_ID = '22222222-2222-4222-8222-222222222222'
const USER_ID = '33333333-3333-4333-8333-333333333333'
const ORDER_ID = '44444444-4444-4444-8444-444444444444'
const PAYMENT_ID = '55555555-5555-4555-8555-555555555555'
const REFUND_ID = '66666666-6666-4666-8666-666666666666'
const NOW = new Date('2026-12-08T12:00:00.000Z')

const CONTEXT: PaymentContext = {
  tenantId: TENANT_ID,
  establishmentId: ESTABLISHMENT_ID,
  userId: USER_ID
}

function paymentInput(overrides: Record<string, unknown> = {}) {
  return parseOrThrow(recordPaymentSchema, {
    orderId: ORDER_ID,
    method: 'MOBILE_MONEY',
    amountCents: 1500,
    idempotencyKey: 'paiement-2026-0001',
    ...overrides
  })
}

function paymentRecord(overrides: Partial<PaymentStateRecord> = {}): PaymentStateRecord {
  return {
    id: PAYMENT_ID,
    orderId: ORDER_ID,
    status: 'PENDING',
    method: 'MOBILE_MONEY',
    amountCents: 1500,
    providerReference: null,
    ...overrides
  }
}

test('un paiement électronique démarre en attente, jamais payé', () => {
  const draft = buildPaymentDraft(paymentInput(), CONTEXT, NOW)
  assert.equal(draft.status, 'PENDING')
  assert.equal(draft.confirmedAt, null)
  assert.equal(draft.amountCents, 1500)
  assert.equal(draft.idempotencyKey, 'paiement-2026-0001')
})

test('un paiement en espèces ne porte pas de référence prestataire', () => {
  const input = paymentInput({ method: 'CASH', providerReference: 'MOBILE-001' })
  assert.throws(
    () => buildPaymentDraft(input, CONTEXT, NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('un montant nul est refusé par le schéma', () => {
  assert.throws(
    () => paymentInput({ amountCents: 0 }),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('une confirmation électronique sans vérification prestataire est refusée', () => {
  const input = parseOrThrow(paymentConfirmationSchema, {
    providerVerified: false,
    providerReference: 'MOBILE-001'
  })
  assert.throws(
    () => confirmPayment(paymentRecord(), input, USER_ID, NOW),
    (error: unknown) => (error as { code?: string }).code === 'PAYMENT_NOT_CONFIRMED'
  )
})

test('une confirmation électronique vérifiée devient confirmée', () => {
  const input = parseOrThrow(paymentConfirmationSchema, {
    providerVerified: true,
    providerReference: 'MOBILE-001'
  })
  const result = confirmPayment(paymentRecord(), input, USER_ID, NOW)
  assert.equal(result.status, 'CONFIRMED')
  assert.equal(result.providerReference, 'MOBILE-001')
  assert.equal(result.confirmedByUserId, USER_ID)
})

test('un paiement en espèces peut être confirmé sans prestataire', () => {
  const input = parseOrThrow(paymentConfirmationSchema, { providerVerified: false })
  const result = confirmPayment(
    paymentRecord({ method: 'CASH' }),
    input,
    USER_ID,
    NOW
  )
  assert.equal(result.status, 'CONFIRMED')
  assert.equal(result.providerReference, null)
})

test('tout moyen non espèces exige une vérification prestataire', () => {
  const unverified = parseOrThrow(paymentConfirmationSchema, {
    providerVerified: false,
    providerReference: 'VIREMENT-001'
  })
  assert.throws(
    () => confirmPayment(paymentRecord({ method: 'OTHER' }), unverified, USER_ID, NOW),
    (error: unknown) => (error as { code?: string }).code === 'PAYMENT_NOT_CONFIRMED'
  )
  const verified = parseOrThrow(paymentConfirmationSchema, {
    providerVerified: true,
    providerReference: 'VIREMENT-001'
  })
  const result = confirmPayment(
    paymentRecord({ method: 'OTHER', providerReference: 'VIREMENT-001' }),
    verified,
    USER_ID,
    NOW
  )
  assert.equal(result.status, 'CONFIRMED')
})

test('un paiement déjà confirmé ne peut pas être reconfirmé', () => {
  const input = parseOrThrow(paymentConfirmationSchema, {
    providerVerified: true,
    providerReference: 'MOBILE-001'
  })
  assert.throws(
    () => confirmPayment(paymentRecord({ status: 'CONFIRMED' }), input, USER_ID, NOW),
    (error: unknown) => (error as { code?: string }).code === 'STATE_TRANSITION_FORBIDDEN'
  )
})

test('les paiements multiples ne dépassent pas le total dû', () => {
  assert.doesNotThrow(() => assertPaymentAllocation(3000, 1500, 1500))
  assert.throws(
    () => assertPaymentAllocation(3000, 1500, 1600),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
  assert.equal(remainingDueCents(3000, 1500), 1500)
  assert.equal(remainingDueCents(3000, 4000), 0)
})

test('annuler un paiement en attente conserve le motif et l auteur', () => {
  const input = parseOrThrow(paymentCancellationSchema, { reason: 'Client parti' })
  const result = cancelPendingPayment(paymentRecord(), input.reason, USER_ID, NOW)
  assert.equal(result.status, 'CANCELLED')
  assert.equal(result.reason, 'Client parti')
  assert.equal(result.cancelledByUserId, USER_ID)
})

test('un paiement confirmé ne peut pas être annulé', () => {
  assert.throws(
    () => cancelPendingPayment(paymentRecord({ status: 'CONFIRMED' }), 'Erreur', USER_ID, NOW),
    (error: unknown) => (error as { code?: string }).code === 'STATE_TRANSITION_FORBIDDEN'
  )
})

test('un remboursement exige un paiement confirmé', () => {
  const input = parseOrThrow(refundSchema, {
    paymentId: PAYMENT_ID,
    amountCents: 500,
    reason: 'Plat non conforme',
    idempotencyKey: 'remboursement-2026-0001'
  })
  assert.throws(
    () => buildRefundDraft(paymentRecord(), 0, input, CONTEXT, NOW),
    (error: unknown) => (error as { code?: string }).code === 'STATE_TRANSITION_FORBIDDEN'
  )
})

test('un remboursement ne dépasse pas le montant encaissé', () => {
  const input = parseOrThrow(refundSchema, {
    paymentId: PAYMENT_ID,
    amountCents: 1200,
    reason: 'Plat non conforme',
    idempotencyKey: 'remboursement-2026-0001'
  })
  assert.throws(
    () => buildRefundDraft(paymentRecord({ status: 'CONFIRMED' }), 500, input, CONTEXT, NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('un remboursement partiel reste en attente et garde sa trace', () => {
  const input = parseOrThrow(refundSchema, {
    paymentId: PAYMENT_ID,
    amountCents: 500,
    reason: 'Plat non conforme',
    idempotencyKey: 'remboursement-2026-0001'
  })
  const draft = buildRefundDraft(
    paymentRecord({ status: 'CONFIRMED' }),
    0,
    input,
    CONTEXT,
    NOW
  )
  assert.equal(draft.status, 'PENDING')
  assert.equal(draft.amountCents, 500)
  assert.equal(draft.reason, 'Plat non conforme')
  assert.equal(draft.orderId, ORDER_ID)
})

test('un remboursement électronique exige une vérification prestataire', () => {
  const refund: RefundStateRecord = {
    id: REFUND_ID,
    paymentId: PAYMENT_ID,
    orderId: ORDER_ID,
    status: 'PENDING',
    amountCents: 500,
    providerReference: null
  }
  const unverified = parseOrThrow(refundConfirmationSchema, {
    providerVerified: false,
    providerReference: 'MOBILE-REFUND-001'
  })
  assert.throws(
    () => confirmRefund(refund, paymentRecord({ status: 'CONFIRMED' }), unverified, USER_ID, NOW),
    (error: unknown) => (error as { code?: string }).code === 'PAYMENT_NOT_CONFIRMED'
  )

  const verified = parseOrThrow(refundConfirmationSchema, {
    providerVerified: true,
    providerReference: 'MOBILE-REFUND-001'
  })
  const result = confirmRefund(
    refund,
    paymentRecord({ status: 'CONFIRMED' }),
    verified,
    USER_ID,
    NOW
  )
  assert.equal(result.status, 'CONFIRMED')
  assert.equal(result.providerReference, 'MOBILE-REFUND-001')
})

test('un remboursement ne peut pas être confirmé sur un autre paiement', () => {
  const refund: RefundStateRecord = {
    id: REFUND_ID,
    paymentId: '77777777-7777-4777-8777-777777777777',
    orderId: ORDER_ID,
    status: 'PENDING',
    amountCents: 500,
    providerReference: null
  }
  const input = parseOrThrow(refundConfirmationSchema, { providerVerified: false })
  assert.throws(
    () => confirmRefund(refund, paymentRecord({ status: 'CONFIRMED', method: 'CASH' }), input, USER_ID, NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('un remboursement en espèces peut être confirmé sans prestataire', () => {
  const refund: RefundStateRecord = {
    id: REFUND_ID,
    paymentId: PAYMENT_ID,
    orderId: ORDER_ID,
    status: 'PENDING',
    amountCents: 500,
    providerReference: null
  }
  const input = parseOrThrow(refundConfirmationSchema, { providerVerified: false })
  const result = confirmRefund(
    refund,
    paymentRecord({ status: 'CONFIRMED', method: 'CASH' }),
    input,
    USER_ID,
    NOW
  )
  assert.equal(result.status, 'CONFIRMED')
  assert.equal(result.providerReference, null)
})
