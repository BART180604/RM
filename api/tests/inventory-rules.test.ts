import assert from 'node:assert/strict'
import test from 'node:test'
import { parseOrThrow } from '../src/shared/validation/schemas'
import {
  physicalCountSchema,
  recipeCostSchema,
  stockMovementSchema
} from '../src/modules/inventory/inventory.schema'
import {
  applyStockMovement,
  buildCompensatingMovement,
  buildPhysicalCount,
  buildStockMovement,
  computeRecipeCost
} from '../src/modules/inventory/inventory.service'
import type { InventoryContext } from '../src/modules/inventory/inventory.types'

const TENANT_ID = '11111111-1111-4111-8111-111111111111'
const ESTABLISHMENT_ID = '22222222-2222-4222-8222-222222222222'
const USER_ID = '33333333-3333-4333-8333-333333333333'
const INGREDIENT_ID = '44444444-4444-4444-8444-444444444444'
const NOW = new Date('2026-12-08T12:00:00.000Z')

const CONTEXT: InventoryContext = {
  tenantId: TENANT_ID,
  establishmentId: ESTABLISHMENT_ID,
  userId: USER_ID
}

function movementInput(overrides: Record<string, unknown> = {}) {
  return parseOrThrow(stockMovementSchema, {
    ingredientId: INGREDIENT_ID,
    type: 'INTAKE',
    quantity: 10,
    ...overrides
  })
}

test('une entrée augmente le stock et une consommation le diminue', () => {
  const intake = buildStockMovement(movementInput(), CONTEXT, NOW)
  const consumption = buildStockMovement(
    movementInput({ type: 'CONSUMPTION', quantity: 4 }),
    CONTEXT,
    NOW
  )
  assert.equal(intake.signedQuantity, 10)
  assert.equal(consumption.signedQuantity, -4)
  assert.equal(applyStockMovement(10, intake), 20)
  assert.equal(applyStockMovement(10, consumption), 6)
})

test('une perte exige un motif', () => {
  const input = movementInput({ type: 'LOSS', quantity: 2 })
  assert.throws(
    () => buildStockMovement(input, CONTEXT, NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('un ajustement peut être négatif mais jamais nul', () => {
  const adjustment = buildStockMovement(
    movementInput({ type: 'ADJUSTMENT', quantity: -3, reason: 'Erreur de saisie' }),
    CONTEXT,
    NOW
  )
  assert.equal(adjustment.signedQuantity, -3)
  assert.throws(
    () => movementInput({ type: 'ADJUSTMENT', quantity: 0, reason: 'Erreur de saisie' }),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('un mouvement ne peut pas rendre le stock négatif', () => {
  assert.throws(
    () => applyStockMovement(2, { signedQuantity: -3 }),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('une contre-écriture inverse le mouvement sans le supprimer', () => {
  const movement = buildStockMovement(movementInput(), CONTEXT, NOW)
  const compensation = buildCompensatingMovement(
    { ...movement, id: 'mouvement-1' },
    'Correction de réception',
    USER_ID,
    NOW
  )
  assert.equal(compensation.type, 'ADJUSTMENT')
  assert.equal(compensation.signedQuantity, -10)
  assert.equal(compensation.correctsMovementId, 'mouvement-1')
  assert.equal(compensation.reason, 'Correction de réception')
})

test('un comptage sans écart ne crée aucun mouvement', () => {
  const input = parseOrThrow(physicalCountSchema, {
    ingredientId: INGREDIENT_ID,
    theoreticalQuantity: 12,
    countedQuantity: 12
  })
  const result = buildPhysicalCount(input, CONTEXT, NOW)
  assert.equal(result.movement, null)
  assert.equal(result.varianceQuantity, 0)
  assert.equal(result.estimated, true)
})

test('un écart de comptage sans motif est refusé', () => {
  const input = parseOrThrow(physicalCountSchema, {
    ingredientId: INGREDIENT_ID,
    theoreticalQuantity: 12,
    countedQuantity: 10
  })
  assert.throws(
    () => buildPhysicalCount(input, CONTEXT, NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('un écart de comptage motivé devient un mouvement estimatif', () => {
  const input = parseOrThrow(physicalCountSchema, {
    ingredientId: INGREDIENT_ID,
    theoreticalQuantity: 12,
    countedQuantity: 10,
    reason: 'Casse constatée'
  })
  const result = buildPhysicalCount(input, CONTEXT, NOW)
  assert.equal(result.varianceQuantity, -2)
  assert.equal(result.movement?.type, 'INVENTORY')
  assert.equal(result.movement?.signedQuantity, -2)
  assert.equal(result.movement?.source, 'PHYSICAL_COUNT')
  assert.equal(result.movement?.reason, 'Casse constatée')
  assert.equal(result.estimated, true)
})

test('le coût d une recette reste entier et annonce son caractère estimatif', () => {
  const input = parseOrThrow(recipeCostSchema, {
    yieldQuantity: 4,
    items: [
      { ingredientId: INGREDIENT_ID, quantity: 3, costPerUnitCents: 250 },
      {
        ingredientId: '55555555-5555-4555-8555-555555555555',
        quantity: 2,
        costPerUnitCents: 125
      }
    ]
  })
  const cost = computeRecipeCost(input.items, input.yieldQuantity)
  assert.equal(cost.totalCostCents, 1000)
  assert.equal(cost.unitCostCents, 250)
  assert.equal(Number.isInteger(cost.unitCostCents), true)
  assert.equal(cost.estimated, true)
})

test('une recette sans ingrédient ou avec rendement nul est refusée', () => {
  assert.throws(
    () => computeRecipeCost([], 1),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
  assert.throws(
    () =>
      computeRecipeCost(
        [{ ingredientId: INGREDIENT_ID, quantity: 1, costPerUnitCents: 100 }],
        0
      ),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})
