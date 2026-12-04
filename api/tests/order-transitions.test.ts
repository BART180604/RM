import assert from 'node:assert/strict'
import test from 'node:test'
import { parseOrThrow } from '../src/shared/validation/schemas'
import { orderTransitionSchema } from '../src/modules/orders/orders.schema'
import { applyTransition } from '../src/modules/orders/orders.service'
import type { OrderStateBundle } from '../src/modules/orders/orders.types'

const CURRENT: OrderStateBundle = {
  orderState: 'CONFIRMED',
  preparationState: 'PREPARING',
  fulfilmentState: 'TO_HAND_OVER',
  paymentState: 'PARTIALLY_PAID'
}
const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
const NOW = new Date('2026-11-30T12:00:00.000Z')

test('une transition ne modifie que sa dimension', () => {
  const transition = parseOrThrow(orderTransitionSchema, {
    dimension: 'PREPARATION',
    toState: 'READY',
    reason: 'Plat prêt après contrôle cuisinier'
  })
  const result = applyTransition(CURRENT, transition, ACTOR_ID, NOW)
  assert.equal(result.next.preparationState, 'READY')
  assert.equal(result.next.orderState, 'CONFIRMED')
  assert.equal(result.next.fulfilmentState, 'TO_HAND_OVER')
  assert.equal(result.next.paymentState, 'PARTIALLY_PAID')
  assert.deepEqual(result.history, {
    dimension: 'PREPARATION',
    fromState: 'PREPARING',
    toState: 'READY',
    reason: 'Plat prêt après contrôle cuisinier',
    actorId: ACTOR_ID,
    createdAt: NOW
  })
})

test('un état cible inconnu est refusé', () => {
  const transition = parseOrThrow(orderTransitionSchema, {
    dimension: 'ORDER',
    toState: 'ENVOYE',
    reason: 'Transition non prévue'
  })
  assert.throws(
    () => applyTransition(CURRENT, transition, ACTOR_ID, NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('une transition sans changement est refusée', () => {
  const transition = parseOrThrow(orderTransitionSchema, {
    dimension: 'ORDER',
    toState: 'CONFIRMED',
    reason: 'Confirmation répétée'
  })
  assert.throws(
    () => applyTransition(CURRENT, transition, ACTOR_ID, NOW),
    (error: unknown) => (error as { code?: string }).code === 'CONFLICT'
  )
})

test('un motif trop court est refusé', () => {
  assert.throws(
    () =>
      parseOrThrow(orderTransitionSchema, {
        dimension: 'FULFILMENT',
        toState: 'HANDED_OVER',
        reason: 'OK'
      }),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('les combinaisons précédemment impossibles restent possibles', () => {
  const transition = parseOrThrow(orderTransitionSchema, {
    dimension: 'FULFILMENT',
    toState: 'DELIVERED',
    reason: 'Livraison confirmée par le coursier'
  })
  const result = applyTransition(CURRENT, transition, ACTOR_ID, NOW)
  assert.equal(result.next.fulfilmentState, 'DELIVERED')
  assert.equal(result.next.paymentState, 'PARTIALLY_PAID')
})
