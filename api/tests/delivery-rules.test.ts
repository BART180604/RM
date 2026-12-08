import assert from 'node:assert/strict'
import test from 'node:test'
import { parseOrThrow } from '../src/shared/validation/schemas'
import {
  assignCourierSchema,
  createDeliverySchema,
  deliveryTransitionSchema
} from '../src/modules/deliveries/deliveries.schema'
import {
  assignCourier,
  buildDeliveryDraft,
  transitionDelivery
} from '../src/modules/deliveries/deliveries.service'
import type {
  DeliveryContext,
  DeliveryStateRecord
} from '../src/modules/deliveries/deliveries.types'

const TENANT_ID = '11111111-1111-4111-8111-111111111111'
const ESTABLISHMENT_ID = '22222222-2222-4222-8222-222222222222'
const USER_ID = '33333333-3333-4333-8333-333333333333'
const ORDER_ID = '44444444-4444-4444-8444-444444444444'
const DELIVERY_ID = '55555555-5555-4555-8555-555555555555'
const COURIER_ID = '66666666-6666-4666-8666-666666666666'
const OTHER_COURIER_ID = '77777777-7777-4777-8777-777777777777'
const NOW = new Date('2026-12-08T12:00:00.000Z')

const CONTEXT: DeliveryContext = {
  tenantId: TENANT_ID,
  establishmentId: ESTABLISHMENT_ID,
  userId: USER_ID
}

function deliveryInput(overrides: Record<string, unknown> = {}) {
  return parseOrThrow(createDeliverySchema, {
    orderId: ORDER_ID,
    destination: 'Cotonou, Akpakpa',
    phone: '01 02 03 04 05',
    windowStart: '2026-12-08T13:00:00.000Z',
    windowEnd: '2026-12-08T14:00:00.000Z',
    feeCents: 500,
    idempotencyKey: 'livraison-2026-0001',
    ...overrides
  })
}

function deliveryRecord(overrides: Partial<DeliveryStateRecord> = {}): DeliveryStateRecord {
  return {
    id: DELIVERY_ID,
    orderId: ORDER_ID,
    state: 'TO_ASSIGN',
    courierId: null,
    windowStart: new Date('2026-12-08T13:00:00.000Z'),
    windowEnd: new Date('2026-12-08T14:00:00.000Z'),
    ...overrides
  }
}

test('une livraison démarre sans coursier et avec des frais entiers', () => {
  const draft = buildDeliveryDraft(deliveryInput(), CONTEXT, NOW)
  assert.equal(draft.state, 'TO_ASSIGN')
  assert.equal(draft.destination, 'Cotonou, Akpakpa')
  assert.equal(draft.phone, '0102030405')
  assert.equal(draft.feeCents, 500)
  assert.equal(draft.createdByUserId, USER_ID)
  assert.equal(draft.idempotencyKey, 'livraison-2026-0001')
})

test('les frais de livraison par défaut sont nuls et restent entiers', () => {
  const draft = buildDeliveryDraft(deliveryInput({ feeCents: undefined }), CONTEXT, NOW)
  assert.equal(draft.feeCents, 0)
  assert.throws(
    () => deliveryInput({ feeCents: 500.5 }),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('une fenêtre de livraison exige un début et une fin cohérents', () => {
  assert.throws(
    () => buildDeliveryDraft(deliveryInput({ windowEnd: undefined }), CONTEXT, NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
  assert.throws(
    () =>
      buildDeliveryDraft(
        deliveryInput({
          windowStart: '2026-12-08T14:00:00.000Z',
          windowEnd: '2026-12-08T13:00:00.000Z'
        }),
        CONTEXT,
        NOW
      ),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('une destination vide est refusée', () => {
  assert.throws(
    () => deliveryInput({ destination: '  ' }),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('un coursier peut être affecté puis remplacé, avec traçabilité', () => {
  const first = assignCourier(deliveryRecord(), COURIER_ID, USER_ID, NOW)
  assert.equal(first.previousCourierId, null)
  assert.equal(first.courierId, COURIER_ID)
  assert.equal(first.assignedByUserId, USER_ID)

  const replacement = assignCourier(
    deliveryRecord({ state: 'ASSIGNED', courierId: COURIER_ID }),
    OTHER_COURIER_ID,
    USER_ID,
    NOW
  )
  assert.equal(replacement.previousCourierId, COURIER_ID)
  assert.equal(replacement.courierId, OTHER_COURIER_ID)
})

test('le même coursier ne peut pas être réaffecté sans changement', () => {
  assert.throws(
    () =>
      assignCourier(
        deliveryRecord({ state: 'ASSIGNED', courierId: COURIER_ID }),
        COURIER_ID,
        USER_ID,
        NOW
      ),
    (error: unknown) => (error as { code?: string }).code === 'CONFLICT'
  )
})

test('une livraison déjà remise n accepte plus de coursier', () => {
  assert.throws(
    () => assignCourier(deliveryRecord({ state: 'DELIVERED' }), COURIER_ID, USER_ID, NOW),
    (error: unknown) => (error as { code?: string }).code === 'STATE_TRANSITION_FORBIDDEN'
  )
})

test('passer une livraison en affectée exige un coursier', () => {
  const input = parseOrThrow(deliveryTransitionSchema, { toState: 'ASSIGNED' })
  assert.throws(
    () => transitionDelivery(deliveryRecord(), input, USER_ID, NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )

  const result = transitionDelivery(
    deliveryRecord({ courierId: COURIER_ID }),
    input,
    USER_ID,
    NOW
  )
  assert.equal(result.state, 'ASSIGNED')
  assert.equal(result.event, null)
})

test('le départ émet un événement daté sans confirmer la remise', () => {
  const input = parseOrThrow(deliveryTransitionSchema, { toState: 'EN_ROUTE' })
  const result = transitionDelivery(
    deliveryRecord({ state: 'ASSIGNED', courierId: COURIER_ID }),
    input,
    USER_ID,
    NOW
  )
  assert.equal(result.state, 'EN_ROUTE')
  assert.equal(result.event?.type, 'DEPARTED')
  assert.equal(result.event?.actorId, USER_ID)
  assert.equal(result.deliveredAt, null)
})

test('une livraison remise exige une preuve', () => {
  const withoutProof = parseOrThrow(deliveryTransitionSchema, { toState: 'DELIVERED' })
  assert.throws(
    () =>
      transitionDelivery(
        deliveryRecord({ state: 'EN_ROUTE', courierId: COURIER_ID }),
        withoutProof,
        USER_ID,
        NOW
      ),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )

  const withProof = parseOrThrow(deliveryTransitionSchema, {
    toState: 'DELIVERED',
    proof: { type: 'CODE', value: '1234' }
  })
  const result = transitionDelivery(
    deliveryRecord({ state: 'EN_ROUTE', courierId: COURIER_ID }),
    withProof,
    USER_ID,
    NOW
  )
  assert.equal(result.state, 'DELIVERED')
  assert.equal(result.event?.type, 'DELIVERED')
  assert.equal(result.deliveredAt?.getTime(), NOW.getTime())
  assert.deepEqual(result.proof, { type: 'CODE', value: '1234' })
})

test('un incident exige un motif', () => {
  const input = parseOrThrow(deliveryTransitionSchema, { toState: 'INCIDENT' })
  assert.throws(
    () =>
      transitionDelivery(
        deliveryRecord({ state: 'EN_ROUTE', courierId: COURIER_ID }),
        input,
        USER_ID,
        NOW
      ),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )

  const withReason = parseOrThrow(deliveryTransitionSchema, {
    toState: 'INCIDENT',
    reason: 'Client injoignable'
  })
  const result = transitionDelivery(
    deliveryRecord({ state: 'EN_ROUTE', courierId: COURIER_ID }),
    withReason,
    USER_ID,
    NOW
  )
  assert.equal(result.state, 'INCIDENT')
  assert.equal(result.event?.type, 'INCIDENT')
  assert.equal(result.event?.note, 'Client injoignable')
})

test('une livraison remise est terminale', () => {
  const input = parseOrThrow(deliveryTransitionSchema, { toState: 'EN_ROUTE' })
  assert.throws(
    () => transitionDelivery(deliveryRecord({ state: 'DELIVERED' }), input, USER_ID, NOW),
    (error: unknown) => (error as { code?: string }).code === 'STATE_TRANSITION_FORBIDDEN'
  )
})

test('un incident peut être repris en route', () => {
  const input = parseOrThrow(deliveryTransitionSchema, { toState: 'EN_ROUTE' })
  const result = transitionDelivery(
    deliveryRecord({ state: 'INCIDENT', courierId: COURIER_ID }),
    input,
    USER_ID,
    NOW
  )
  assert.equal(result.state, 'EN_ROUTE')
  assert.equal(result.event?.type, 'DEPARTED')
})

test('l affectation valide un identifiant de coursier', () => {
  assert.throws(
    () => parseOrThrow(assignCourierSchema, { courierId: 'pas-un-uuid' }),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})
