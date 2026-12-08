import assert from 'node:assert/strict'
import test from 'node:test'
import { parseOrThrow } from '../src/shared/validation/schemas'
import {
  createCustomerSchema,
  customerAnonymizationSchema,
  updateCustomerSchema
} from '../src/modules/customers/customers.schema'
import {
  anonymizeCustomer,
  applyCustomerUpdate,
  assertUniquePhone,
  buildCustomerDraft,
  matchesCustomerQuery
} from '../src/modules/customers/customers.service'
import type {
  CustomerContext,
  CustomerStateRecord
} from '../src/modules/customers/customers.types'

const TENANT_ID = '11111111-1111-4111-8111-111111111111'
const ESTABLISHMENT_ID = '22222222-2222-4222-8222-222222222222'
const USER_ID = '33333333-3333-4333-8333-333333333333'
const CUSTOMER_ID = '44444444-4444-4444-8444-444444444444'
const NOW = new Date('2026-12-08T12:00:00.000Z')

const CONTEXT: CustomerContext = {
  tenantId: TENANT_ID,
  establishmentId: ESTABLISHMENT_ID,
  userId: USER_ID
}

function customerRecord(overrides: Partial<CustomerStateRecord> = {}): CustomerStateRecord {
  return {
    id: CUSTOMER_ID,
    name: 'Awa Houngbo',
    phone: '22901020304',
    email: 'awa@example.com',
    preferences: 'Sans piment',
    anonymizedAt: null,
    hasOrders: true,
    ...overrides
  }
}

test('un client normalise son téléphone et son e-mail', () => {
  const input = parseOrThrow(createCustomerSchema, {
    name: '  Awa Houngbo ',
    phone: '+229 01 02 03 04',
    email: 'Awa@Example.COM',
    preferences: ' Sans piment '
  })
  const draft = buildCustomerDraft(input, CONTEXT, NOW)
  assert.equal(draft.name, 'Awa Houngbo')
  assert.equal(draft.phone, '22901020304')
  assert.equal(draft.email, 'awa@example.com')
  assert.equal(draft.preferences, 'Sans piment')
  assert.equal(draft.createdByUserId, USER_ID)
  assert.equal(draft.createdAt.getTime(), NOW.getTime())
})

test('un client sans identifiant est refusé', () => {
  assert.throws(
    () => parseOrThrow(createCustomerSchema, {}),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('un téléphone invalide est refusé', () => {
  const input = parseOrThrow(createCustomerSchema, { phone: 'abcdef' })
  assert.throws(
    () => buildCustomerDraft(input, CONTEXT, NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('un numéro déjà présent est refusé quelle que soit la mise en forme', () => {
  assert.throws(
    () => assertUniquePhone('22901020304', ['+229 01 02 03 04']),
    (error: unknown) => (error as { code?: string }).code === 'CONFLICT'
  )
  assert.doesNotThrow(() => assertUniquePhone('22901020304', ['22901020305']))
  assert.doesNotThrow(() => assertUniquePhone(null, ['22901020304']))
})

test('une modification partielle conserve les autres champs', () => {
  const input = parseOrThrow(updateCustomerSchema, { preferences: 'Sans oignon' })
  const update = applyCustomerUpdate(customerRecord(), input, NOW)
  assert.equal(update.name, 'Awa Houngbo')
  assert.equal(update.phone, '22901020304')
  assert.equal(update.preferences, 'Sans oignon')
  assert.equal(update.updatedAt.getTime(), NOW.getTime())
})

test('une modification ne peut pas vider tous les identifiants', () => {
  assert.throws(
    () => applyCustomerUpdate(customerRecord({ phone: null, email: null }), { name: '   ' }, NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('un client anonymisé ne peut plus être modifié', () => {
  const input = parseOrThrow(updateCustomerSchema, { preferences: 'Sans oignon' })
  assert.throws(
    () => applyCustomerUpdate(customerRecord({ anonymizedAt: NOW }), input, NOW),
    (error: unknown) => (error as { code?: string }).code === 'CONFLICT'
  )
})

test('une anonymisation exige un motif et conserve les commandes', () => {
  const input = parseOrThrow(customerAnonymizationSchema, { reason: 'Demande du client' })
  const result = anonymizeCustomer(customerRecord(), input, USER_ID, NOW, 3)
  assert.equal(result.customerId, CUSTOMER_ID)
  assert.equal(result.reason, 'Demande du client')
  assert.equal(result.anonymizedByUserId, USER_ID)
  assert.equal(result.retainedOrderCount, 3)
  assert.deepEqual(result.scrubbedFields, ['name', 'phone', 'email', 'preferences'])
  assert.equal(result.anonymizedAt.getTime(), NOW.getTime())
})

test('un client déjà anonymisé ne peut pas être réanonymisé', () => {
  const input = parseOrThrow(customerAnonymizationSchema, { reason: 'Demande du client' })
  assert.throws(
    () => anonymizeCustomer(customerRecord({ anonymizedAt: NOW }), input, USER_ID, NOW),
    (error: unknown) => (error as { code?: string }).code === 'CONFLICT'
  )
})

test('la recherche client ignore les accents et accepte un téléphone partiel', () => {
  assert.equal(matchesCustomerQuery(customerRecord({ name: 'Hélène Adjo' }), 'helene'), true)
  assert.equal(matchesCustomerQuery(customerRecord(), 'awa'), true)
  assert.equal(matchesCustomerQuery(customerRecord(), '0102'), true)
  assert.equal(matchesCustomerQuery(customerRecord(), 'example'), true)
  assert.equal(matchesCustomerQuery(customerRecord(), 'inconnu'), false)
  assert.equal(matchesCustomerQuery(customerRecord(), '   '), false)
})
