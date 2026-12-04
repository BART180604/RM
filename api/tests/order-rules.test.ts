import assert from 'node:assert/strict'
import test from 'node:test'
import { parseOrThrow } from '../src/shared/validation/schemas'
import { createOrderSchema } from '../src/modules/orders/orders.schema'
import { buildOrderDraft, derivePaymentState } from '../src/modules/orders/orders.service'
import type { OrderCreationContext } from '../src/modules/orders/orders.types'

const CONTEXT: OrderCreationContext = {
  tenantId: '11111111-1111-4111-8111-111111111111',
  establishmentId: '22222222-2222-4222-8222-222222222222',
  userId: '33333333-3333-4333-8333-333333333333'
}

function orderInput(overrides: Record<string, unknown> = {}) {
  return parseOrThrow(createOrderSchema, {
    channel: 'ON_SITE',
    idempotencyKey: 'cle-idempotente-2026',
    lines: [
      {
        productId: '44444444-4444-4444-8444-444444444444',
        productNameSnapshot: 'Jollof poulet',
        variantNameSnapshot: 'Grand',
        unitPriceCents: 1500,
        quantity: 2,
        instruction: 'Sans oignon',
        options: [{ groupName: 'Piment', optionName: 'Fort', priceDeltaCents: 200 }]
      }
    ],
    ...overrides
  })
}

test('les lignes figent nom, prix, options et instruction', () => {
  const draft = buildOrderDraft(orderInput(), CONTEXT, 'XOF')
  assert.equal(draft.lines[0].productNameSnapshot, 'Jollof poulet')
  assert.equal(draft.lines[0].variantNameSnapshot, 'Grand')
  assert.equal(draft.lines[0].unitPriceCents, 1500)
  assert.equal(draft.lines[0].instruction, 'Sans oignon')
  assert.deepEqual(draft.lines[0].options, [
    { groupNameSnapshot: 'Piment', optionNameSnapshot: 'Fort', priceDeltaCents: 200 }
  ])
  assert.equal(draft.lines[0].lineTotalCents, 3400)
  assert.equal(draft.currency, 'XOF')
})

test('les totaux restent en unités monétaires entières', () => {
  const draft = buildOrderDraft(
    { ...orderInput(), discountCents: 400, taxCents: 100, tipCents: 200 },
    CONTEXT,
    'XOF'
  )
  assert.equal(draft.subtotalCents, 3400)
  assert.equal(draft.totalCents, 3300)
  assert.equal(Number.isInteger(draft.totalCents), true)
})

test('un montant décimal est refusé', () => {
  assert.throws(
    () => orderInput({ lines: [{ productNameSnapshot: 'Jollof', unitPriceCents: 1500.5, quantity: 1 }] }),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('une remise supérieure au sous-total est refusée', () => {
  assert.throws(
    () => buildOrderDraft({ ...orderInput(), discountCents: 3500 }, CONTEXT, 'XOF'),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('une ligne devenue négative par options est refusée', () => {
  const input = orderInput({
    lines: [
      {
        productNameSnapshot: 'Jollof',
        unitPriceCents: 1500,
        quantity: 1,
        options: [{ groupName: 'Remise', optionName: 'Erreur', priceDeltaCents: -2000 }]
      }
    ]
  })
  assert.throws(
    () => buildOrderDraft(input, CONTEXT, 'XOF'),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('les quatre dimensions sont initialisées séparément', () => {
  const draft = buildOrderDraft(orderInput(), CONTEXT, 'XOF')
  assert.deepEqual(draft.states, {
    orderState: 'DRAFT',
    preparationState: 'TO_PREPARE',
    fulfilmentState: 'TO_HAND_OVER',
    paymentState: 'UNPAID'
  })
})

test('l état de paiement est dérivé des mouvements confirmés', () => {
  assert.equal(derivePaymentState(0, 0, 1500), 'UNPAID')
  assert.equal(derivePaymentState(700, 0, 1500), 'PARTIALLY_PAID')
  assert.equal(derivePaymentState(1500, 0, 1500), 'PAID')
  assert.equal(derivePaymentState(1500, 500, 1500), 'PARTIALLY_REFUNDED')
  assert.equal(derivePaymentState(1500, 1500, 1500), 'REFUNDED')
})

test('un remboursement supérieur à l encaissement est refusé', () => {
  assert.throws(
    () => derivePaymentState(500, 600, 1500),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})
