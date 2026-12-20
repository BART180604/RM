import assert from 'node:assert/strict'
import test from 'node:test'
import { buildPublicOrderLines } from '../src/modules/orders/orders.service'
import { deriveTrackingToken } from '../src/shared/utils/opaque-token'
import type { PublicCatalogProduct } from '../src/modules/orders/orders.types'

const PRODUCT_ID = '11111111-1111-4111-8111-111111111111'
const GROUP_SAUCE = '22222222-2222-4222-8222-222222222222'
const GROUP_EXTRA = '33333333-3333-4333-8333-333333333333'
const OPTION_PIMENT = '44444444-4444-4444-8444-444444444444'
const OPTION_AIL = '55555555-5555-4555-8555-555555555555'
const OPTION_INDISPO = '66666666-6666-4666-8666-666666666666'
const OPTION_RIZ = '77777777-7777-4777-8777-777777777777'

const PRODUCTS: PublicCatalogProduct[] = [
  {
    id: PRODUCT_ID,
    name: 'Poulet braisé',
    priceCents: 2500,
    groups: [
      {
        id: GROUP_SAUCE,
        name: 'Sauce',
        isRequired: true,
        minSelections: 1,
        maxSelections: 1,
        options: [
          { id: OPTION_PIMENT, name: 'Piment', priceDeltaCents: 0, isAvailable: true },
          { id: OPTION_AIL, name: 'Ail', priceDeltaCents: 100, isAvailable: true },
          { id: OPTION_INDISPO, name: 'Indisponible', priceDeltaCents: 0, isAvailable: false }
        ]
      },
      {
        id: GROUP_EXTRA,
        name: 'Extras',
        isRequired: false,
        minSelections: 0,
        maxSelections: 1,
        options: [{ id: OPTION_RIZ, name: 'Riz', priceDeltaCents: 500, isAvailable: true }]
      }
    ]
  }
]

test('les lignes publiques reprennent le prix et les noms du catalogue serveur', () => {
  const lines = buildPublicOrderLines(
    [{ productId: PRODUCT_ID, quantity: 2, optionIds: [OPTION_PIMENT, OPTION_RIZ], instruction: 'Sans sel' }],
    PRODUCTS
  )
  assert.equal(lines.length, 1)
  assert.equal(lines[0]?.unitPriceCents, 2500)
  assert.equal(lines[0]?.productNameSnapshot, 'Poulet braisé')
  assert.equal(lines[0]?.quantity, 2)
  assert.equal(lines[0]?.instruction, 'Sans sel')
  assert.deepEqual(lines[0]?.options, [
    { groupName: 'Sauce', optionName: 'Piment', priceDeltaCents: 0 },
    { groupName: 'Extras', optionName: 'Riz', priceDeltaCents: 500 }
  ])
})

test('un plat inconnu, une quantité invalide ou une option inconnue est refusé', () => {
  const cases = [
    [{ productId: '00000000-0000-4000-8000-000000000000', quantity: 1 }],
    [{ productId: PRODUCT_ID, quantity: 0 }],
    [{ productId: PRODUCT_ID, quantity: 100 }],
    [{ productId: PRODUCT_ID, quantity: 1, optionIds: ['00000000-0000-4000-8000-000000000000'] }]
  ]
  for (const lines of cases) {
    assert.throws(
      () => buildPublicOrderLines(lines, PRODUCTS),
      (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
    )
  }
})

test('les contraintes de groupe et la disponibilité des options sont vérifiées', () => {
  const cases = [
    [{ productId: PRODUCT_ID, quantity: 1 }], // groupe obligatoire vide
    [{ productId: PRODUCT_ID, quantity: 1, optionIds: [OPTION_PIMENT, OPTION_AIL] }], // trop de sauce
    [{ productId: PRODUCT_ID, quantity: 1, optionIds: [OPTION_PIMENT, OPTION_RIZ, OPTION_RIZ] }], // extra dupliqué
    [{ productId: PRODUCT_ID, quantity: 1, optionIds: [OPTION_INDISPO] }] // option indisponible
  ]
  for (const lines of cases) {
    assert.throws(
      () => buildPublicOrderLines(lines, PRODUCTS),
      (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
    )
  }
})

test('le jeton de suivi est stable par clé mais séparé par tenant', () => {
  const secret = 'secret-de-test-de-32-caracteres-minimum'
  const first = deriveTrackingToken(secret, 'tenant-a', 'cle-commande-1')
  assert.equal(first, deriveTrackingToken(secret, 'tenant-a', 'cle-commande-1'))
  assert.notEqual(first, deriveTrackingToken(secret, 'tenant-b', 'cle-commande-1'))
  assert.notEqual(first, deriveTrackingToken(secret, 'tenant-a', 'cle-commande-2'))
  assert.notEqual(first, deriveTrackingToken('autre-secret-de-test-32-caracteres', 'tenant-a', 'cle-commande-1'))
})
