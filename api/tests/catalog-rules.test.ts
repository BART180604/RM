import assert from 'node:assert/strict'
import test from 'node:test'
import { parseOrThrow } from '../src/shared/validation/schemas'
import {
  categoryClosureSchema,
  createProductSchema,
  productAvailabilityChangeSchema
} from '../src/modules/catalog/catalog.schema'
import {
  applyAvailabilityChange,
  assertUniqueProductName,
  buildCategoryClosure,
  buildProductDraft
} from '../src/modules/catalog/catalog.service'
import type {
  CatalogContext,
  CategoryState,
  ProductCategoryState
} from '../src/modules/catalog/catalog.types'

const TENANT_ID = '11111111-1111-4111-8111-111111111111'
const ESTABLISHMENT_ID = '22222222-2222-4222-8222-222222222222'
const USER_ID = '33333333-3333-4333-8333-333333333333'
const CATEGORY_ID = '44444444-4444-4444-8444-444444444444'
const PRODUCT_ID = '55555555-5555-4555-8555-555555555555'
const NOW = new Date('2026-12-08T12:00:00.000Z')

const CONTEXT: CatalogContext = {
  tenantId: TENANT_ID,
  establishmentId: ESTABLISHMENT_ID,
  userId: USER_ID
}

function productInput(overrides: Record<string, unknown> = {}) {
  return parseOrThrow(createProductSchema, {
    categoryId: CATEGORY_ID,
    name: 'Jollof poulet',
    priceCents: 1500,
    prepTimeMinutes: 20,
    modifierGroups: [
      {
        name: 'Piment',
        isRequired: true,
        minSelections: 1,
        maxSelections: 1,
        options: [
          { name: 'Doux', priceDeltaCents: 0 },
          { name: 'Fort', priceDeltaCents: 200 }
        ]
      }
    ],
    ...overrides
  })
}

test('un plat est créé avec un prix entier et des options figées', () => {
  const draft = buildProductDraft(productInput(), CONTEXT, NOW)
  assert.equal(draft.priceCents, 1500)
  assert.equal(draft.isAvailable, true)
  assert.equal(draft.disabledReason, null)
  assert.equal(draft.modifierGroups[0].options[1].priceDeltaCents, 200)
  assert.equal(draft.createdByUserId, USER_ID)
  assert.equal(draft.createdAt.getTime(), NOW.getTime())
})

test('un prix décimal est refusé avant le service', () => {
  assert.throws(
    () => productInput({ priceCents: 1500.5 }),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('un groupe obligatoire sans sélection minimale est refusé', () => {
  const input = productInput({
    modifierGroups: [
      {
        name: 'Piment',
        isRequired: true,
        minSelections: 0,
        maxSelections: 1,
        options: [{ name: 'Fort', priceDeltaCents: 0 }]
      }
    ]
  })
  assert.throws(
    () => buildProductDraft(input, CONTEXT, NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('un maximum de sélections supérieur aux options est refusé', () => {
  const input = productInput({
    modifierGroups: [
      {
        name: 'Accompagnement',
        isRequired: false,
        minSelections: 0,
        maxSelections: 3,
        options: [{ name: 'Riz', priceDeltaCents: 0 }]
      }
    ]
  })
  assert.throws(
    () => buildProductDraft(input, CONTEXT, NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('deux options identiques sans accent sont refusées', () => {
  const input = productInput({
    modifierGroups: [
      {
        name: 'Boisson',
        isRequired: false,
        minSelections: 0,
        maxSelections: 1,
        options: [
          { name: 'Café', priceDeltaCents: 0 },
          { name: 'Cafe', priceDeltaCents: 0 }
        ]
      }
    ]
  })
  assert.throws(
    () => buildProductDraft(input, CONTEXT, NOW),
    (error: unknown) => (error as { code?: string }).code === 'CONFLICT'
  )
})

test('une option ne peut pas rendre le prix négatif', () => {
  const input = productInput({
    priceCents: 100,
    modifierGroups: [
      {
        name: 'Remise',
        isRequired: false,
        minSelections: 0,
        maxSelections: 1,
        options: [{ name: 'Erreur', priceDeltaCents: -200 }]
      }
    ]
  })
  assert.throws(
    () => buildProductDraft(input, CONTEXT, NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('le nom d un plat est unique sans tenir compte des accents', () => {
  assert.throws(
    () => assertUniqueProductName('Café touba', ['Cafe Touba']),
    (error: unknown) => (error as { code?: string }).code === 'CONFLICT'
  )
  assert.doesNotThrow(() => assertUniqueProductName('Jollof', ['Café touba']))
})

test('une indisponibilité exige un motif', () => {
  const change = parseOrThrow(productAvailabilityChangeSchema, { isAvailable: false })
  assert.throws(
    () =>
      applyAvailabilityChange(
        { productId: PRODUCT_ID, isAvailable: true, disabledReason: null },
        change,
        USER_ID,
        NOW
      ),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('une indisponibilité motivée conserve l état précédent', () => {
  const change = parseOrThrow(productAvailabilityChangeSchema, {
    isAvailable: false,
    reason: 'Rupture de poulet'
  })
  const result = applyAvailabilityChange(
    { productId: PRODUCT_ID, isAvailable: true, disabledReason: null },
    change,
    USER_ID,
    NOW
  )
  assert.equal(result.previousAvailability, true)
  assert.equal(result.isAvailable, false)
  assert.equal(result.reason, 'Rupture de poulet')
  assert.equal(result.actorId, USER_ID)
})

test('remettre un plat en service est tracé sans écraser l historique', () => {
  const change = parseOrThrow(productAvailabilityChangeSchema, { isAvailable: true })
  const result = applyAvailabilityChange(
    { productId: PRODUCT_ID, isAvailable: false, disabledReason: 'Rupture de poulet' },
    change,
    USER_ID,
    NOW
  )
  assert.equal(result.previousAvailability, false)
  assert.equal(result.isAvailable, true)
  assert.equal(result.reason, null)
})

test('changer vers le même état est refusé', () => {
  const change = parseOrThrow(productAvailabilityChangeSchema, {
    isAvailable: true,
    reason: 'Déjà disponible'
  })
  assert.throws(
    () =>
      applyAvailabilityChange(
        { productId: PRODUCT_ID, isAvailable: true, disabledReason: null },
        change,
        USER_ID,
        NOW
      ),
    (error: unknown) => (error as { code?: string }).code === 'CONFLICT'
  )
})

const CATEGORIES: CategoryState[] = [
  { id: 'plats', name: 'Plats', isOpen: true },
  { id: 'boissons', name: 'Boissons', isOpen: true }
]

test('la dernière catégorie ouverte ne peut pas être fermée', () => {
  const input = parseOrThrow(categoryClosureSchema, { reason: 'Fin de carte' })
  assert.throws(
    () =>
      buildCategoryClosure(
        'plats',
        [{ id: 'plats', name: 'Plats', isOpen: true }],
        [],
        input,
        USER_ID,
        NOW
      ),
    (error: unknown) => (error as { code?: string }).code === 'CONFLICT'
  )
})

test('une catégorie avec un plat disponible ne peut pas être fermée', () => {
  const input = parseOrThrow(categoryClosureSchema, { reason: 'Fin de carte' })
  const products: ProductCategoryState[] = [{ categoryId: 'plats', isAvailable: true }]
  assert.throws(
    () => buildCategoryClosure('plats', CATEGORIES, products, input, USER_ID, NOW),
    (error: unknown) => (error as { code?: string }).code === 'CONFLICT'
  )
})

test('une catégorie fermable conserve son motif et son auteur', () => {
  const input = parseOrThrow(categoryClosureSchema, { reason: 'Fin de carte' })
  const result = buildCategoryClosure('plats', CATEGORIES, [], input, USER_ID, NOW)
  assert.equal(result.categoryId, 'plats')
  assert.equal(result.reason, 'Fin de carte')
  assert.equal(result.actorId, USER_ID)
  assert.equal(result.closedAt.getTime(), NOW.getTime())
})
