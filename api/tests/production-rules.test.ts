import assert from 'node:assert/strict'
import test from 'node:test'
import { parseOrThrow } from '../src/shared/validation/schemas'
import {
  createProductionPlanSchema,
  declareWasteSchema,
  productionPlanConfirmationSchema,
  recordProductionBatchSchema
} from '../src/modules/production/production.schema'
import {
  buildProductionBatch,
  buildProductionPlan,
  computeServiceBilan,
  confirmProductionPlan,
  declareWaste
} from '../src/modules/production/production.service'
import type { ProductionContext } from '../src/modules/production/production.types'

const TENANT_ID = '11111111-1111-4111-8111-111111111111'
const ESTABLISHMENT_ID = '22222222-2222-4222-8222-222222222222'
const USER_ID = '33333333-3333-4333-8333-333333333333'
const PRODUCT_ID = '44444444-4444-4444-8444-444444444444'
const PLAN_ID = '55555555-5555-4555-8555-555555555555'
const NOW = new Date('2026-12-08T12:00:00.000Z')

const CONTEXT: ProductionContext = {
  tenantId: TENANT_ID,
  establishmentId: ESTABLISHMENT_ID,
  userId: USER_ID
}

const PLAN_INPUT = {
  productId: PRODUCT_ID,
  serviceDate: '2026-12-08',
  serviceLabel: 'Déjeuner',
  targetQuantity: 20
}

test('un plan de production sépare suggestion et décision', () => {
  const input = parseOrThrow(createProductionPlanSchema, {
    ...PLAN_INPUT,
    suggestedQuantity: 15,
    suggestionSources: ['Ventes des quatre derniers mardis', 'Stock restant estimé']
  })
  const plan = buildProductionPlan(input, CONTEXT, NOW)
  assert.equal(plan.suggestedQuantity, 15)
  assert.equal(plan.targetQuantity, 20)
  assert.deepEqual(plan.suggestionSources, [
    'Ventes des quatre derniers mardis',
    'Stock restant estimé'
  ])
  assert.equal(plan.confirmedAt, null)
  assert.equal(plan.confirmedByUserId, null)
})

test('une suggestion sans source est refusée', () => {
  const input = parseOrThrow(createProductionPlanSchema, {
    ...PLAN_INPUT,
    suggestedQuantity: 15
  })
  assert.throws(
    () => buildProductionPlan(input, CONTEXT, NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('une date de service impossible est refusée', () => {
  const input = parseOrThrow(createProductionPlanSchema, {
    ...PLAN_INPUT,
    serviceDate: '2026-02-31'
  })
  assert.throws(
    () => buildProductionPlan(input, CONTEXT, NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('des sources sans suggestion sont refusées', () => {
  const input = parseOrThrow(createProductionPlanSchema, {
    ...PLAN_INPUT,
    suggestionSources: ['Ventes passées']
  })
  assert.throws(
    () => buildProductionPlan(input, CONTEXT, NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('la confirmation du plan garde l auteur et la date', () => {
  const input = parseOrThrow(productionPlanConfirmationSchema, { targetQuantity: 18 })
  const confirmation = confirmProductionPlan(
    { confirmedByUserId: null, confirmedAt: null },
    input.targetQuantity,
    USER_ID,
    NOW
  )
  assert.equal(confirmation.targetQuantity, 18)
  assert.equal(confirmation.confirmedByUserId, USER_ID)
  assert.equal(confirmation.confirmedAt.getTime(), NOW.getTime())
})

test('un plan déjà confirmé ne peut pas être reconfirmé', () => {
  const input = parseOrThrow(productionPlanConfirmationSchema, { targetQuantity: 18 })
  assert.throws(
    () =>
      confirmProductionPlan(
        { confirmedByUserId: USER_ID, confirmedAt: NOW },
        input.targetQuantity,
        USER_ID,
        NOW
      ),
    (error: unknown) => (error as { code?: string }).code === 'CONFLICT'
  )
})

test('un lot de production refuse une date limite antérieure', () => {
  const input = parseOrThrow(recordProductionBatchSchema, {
    planId: PLAN_ID,
    productId: PRODUCT_ID,
    producedQuantity: 12,
    preparedAt: '2026-12-08T10:00:00.000Z',
    bestBeforeAt: '2026-12-08T09:00:00.000Z'
  })
  assert.throws(
    () => buildProductionBatch(input, CONTEXT, NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('un lot de production conserve les dates UTC et l auteur', () => {
  const input = parseOrThrow(recordProductionBatchSchema, {
    planId: PLAN_ID,
    productId: PRODUCT_ID,
    producedQuantity: 12,
    preparedAt: '2026-12-08T10:00:00.000Z',
    bestBeforeAt: '2026-12-08T16:00:00.000Z'
  })
  const batch = buildProductionBatch(input, CONTEXT, NOW)
  assert.equal(batch.producedQuantity, 12)
  assert.equal(batch.preparedAt.toISOString(), '2026-12-08T10:00:00.000Z')
  assert.equal(batch.bestBeforeAt?.toISOString(), '2026-12-08T16:00:00.000Z')
  assert.equal(batch.producedByUserId, USER_ID)
})

test('une perte exige un motif connu et une valeur estimée entière', () => {
  const valid = parseOrThrow(declareWasteSchema, {
    productId: PRODUCT_ID,
    quantity: 2,
    reason: 'SPOILAGE',
    estimatedValueCents: 3000
  })
  const waste = declareWaste(valid, CONTEXT, NOW)
  assert.equal(waste.reason, 'SPOILAGE')
  assert.equal(waste.estimatedValueCents, 3000)
  assert.equal(waste.declaredByUserId, USER_ID)

  assert.throws(
    () => declareWaste({ ...valid, reason: 'AUTRE' as never }, CONTEXT, NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('le bilan de service distingue vendu, restant et perdu', () => {
  const bilan = computeServiceBilan({
    producedQuantity: 20,
    soldQuantity: 12,
    lostQuantity: 3,
    reservedQuantity: 2
  })
  assert.equal(bilan.remainingQuantity, 5)
  assert.equal(bilan.soldRateBps, 6000)
  assert.equal(bilan.lossRateBps, 1500)
  assert.equal(bilan.leftoverRateBps, 2500)
  assert.equal(bilan.estimated, true)
  assert.equal(bilan.resaleDecision, 'OPERATOR')
})

test('un bilan incohérent est refusé', () => {
  assert.throws(
    () =>
      computeServiceBilan({
        producedQuantity: 10,
        soldQuantity: 8,
        lostQuantity: 3
      }),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})
