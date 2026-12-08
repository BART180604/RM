import assert from 'node:assert/strict'
import test from 'node:test'
import { parseOrThrow } from '../src/shared/validation/schemas'
import {
  createEstablishmentSchema,
  establishmentDeactivationSchema
} from '../src/modules/establishments/establishments.schema'
import {
  assertUniqueEstablishmentName,
  buildEstablishmentDraft,
  deactivateEstablishment,
  reactivateEstablishment
} from '../src/modules/establishments/establishments.service'
import type {
  EstablishmentContext,
  EstablishmentRecord
} from '../src/modules/establishments/establishments.types'

const TENANT_ID = '11111111-1111-4111-8111-111111111111'
const USER_ID = '33333333-3333-4333-8333-333333333333'
const ESTABLISHMENT_ID = '22222222-2222-4222-8222-222222222222'
const NOW = new Date('2026-12-08T12:00:00.000Z')

const CONTEXT: EstablishmentContext = { tenantId: TENANT_ID, userId: USER_ID }

function establishmentInput(overrides: Record<string, unknown> = {}) {
  return parseOrThrow(createEstablishmentSchema, {
    name: '  Maquis du Port ',
    address: '  Cotonou, Akpakpa ',
    phone: '+229 01 02 03 04',
    taxRateBps: 1800,
    openingHours: {
      MONDAY: [
        { opensAt: '11:00', closesAt: '15:00' },
        { opensAt: '18:00', closesAt: '23:00' }
      ]
    },
    ...overrides
  })
}

function establishmentRecord(
  overrides: Partial<EstablishmentRecord> = {}
): EstablishmentRecord {
  return {
    id: ESTABLISHMENT_ID,
    name: 'Maquis du Port',
    isActive: true,
    ...overrides
  }
}

test('un établissement normalise son téléphone et conserve ses horaires triés', () => {
  const draft = buildEstablishmentDraft(establishmentInput(), CONTEXT, NOW)
  assert.equal(draft.name, 'Maquis du Port')
  assert.equal(draft.address, 'Cotonou, Akpakpa')
  assert.equal(draft.phone, '22901020304')
  assert.equal(draft.taxRateBps, 1800)
  assert.equal(draft.isActive, true)
  assert.equal(draft.openingHours?.MONDAY?.length, 2)
  assert.equal(draft.createdByUserId, USER_ID)
})

test('les horaires sont triés par heure d ouverture', () => {
  const draft = buildEstablishmentDraft(
    establishmentInput({
      openingHours: {
        MONDAY: [
          { opensAt: '18:00', closesAt: '23:00' },
          { opensAt: '11:00', closesAt: '15:00' }
        ]
      }
    }),
    CONTEXT,
    NOW
  )
  assert.equal(draft.openingHours?.MONDAY?.[0].opensAt, '11:00')
  assert.equal(draft.openingHours?.MONDAY?.[1].opensAt, '18:00')
})

test('un taux de taxe hors bornes ou décimal est refusé', () => {
  for (const taxRateBps of [-1, 10001, 1800.5]) {
    assert.throws(
      () => establishmentInput({ taxRateBps }),
      (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
    )
  }
})

test('un intervalle mal formé ou inversé est refusé', () => {
  assert.throws(
    () =>
      establishmentInput({
        openingHours: { MONDAY: [{ opensAt: '25:00', closesAt: '15:00' }] }
      }),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )

  const reversed = establishmentInput({
    openingHours: { MONDAY: [{ opensAt: '15:00', closesAt: '15:00' }] }
  })
  assert.throws(
    () => buildEstablishmentDraft(reversed, CONTEXT, NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('deux intervalles qui se chevauchent sont refusés', () => {
  const input = establishmentInput({
    openingHours: {
      MONDAY: [
        { opensAt: '11:00', closesAt: '15:00' },
        { opensAt: '14:00', closesAt: '18:00' }
      ]
    }
  })
  assert.throws(
    () => buildEstablishmentDraft(input, CONTEXT, NOW),
    (error: unknown) => (error as { code?: string }).code === 'CONFLICT'
  )
})

test('des horaires vides ou un jour inconnu sont refusés par le schéma', () => {
  assert.throws(
    () => establishmentInput({ openingHours: {} }),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
  assert.throws(
    () =>
      establishmentInput({
        openingHours: { LUNDI: [{ opensAt: '11:00', closesAt: '15:00' }] }
      }),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('le nom d un établissement est unique sans tenir compte de la casse', () => {
  assert.throws(
    () => assertUniqueEstablishmentName('Maquis du Port', ['maquis du port']),
    (error: unknown) => (error as { code?: string }).code === 'CONFLICT'
  )
  assert.doesNotThrow(() => assertUniqueEstablishmentName('Annexe', ['Maquis du Port']))
})

test('désactiver un établissement exige un motif et épargne le dernier actif', () => {
  const input = parseOrThrow(establishmentDeactivationSchema, { reason: 'Travaux' })
  const result = deactivateEstablishment(establishmentRecord(), 2, input, USER_ID, NOW)
  assert.equal(result.isActive, false)
  assert.equal(result.reason, 'Travaux')
  assert.equal(result.deactivatedByUserId, USER_ID)

  assert.throws(
    () => deactivateEstablishment(establishmentRecord(), 1, input, USER_ID, NOW),
    (error: unknown) => (error as { code?: string }).code === 'CONFLICT'
  )
  assert.throws(
    () => deactivateEstablishment(establishmentRecord({ isActive: false }), 2, input, USER_ID, NOW),
    (error: unknown) => (error as { code?: string }).code === 'CONFLICT'
  )
})

test('un motif de désactivation trop court est refusé par le service', () => {
  assert.throws(
    () => deactivateEstablishment(establishmentRecord(), 2, { reason: 'ab' }, USER_ID, NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('un établissement inactif peut être réactivé, un établissement actif non', () => {
  const reactivated = reactivateEstablishment(
    establishmentRecord({ isActive: false }),
    USER_ID,
    NOW
  )
  assert.equal(reactivated.isActive, true)
  assert.equal(reactivated.reactivatedByUserId, USER_ID)

  assert.throws(
    () => reactivateEstablishment(establishmentRecord(), USER_ID, NOW),
    (error: unknown) => (error as { code?: string }).code === 'CONFLICT'
  )
})
