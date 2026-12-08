import assert from 'node:assert/strict'
import test from 'node:test'
import { parseOrThrow } from '../src/shared/validation/schemas'
import {
  createTenantSchema,
  tenantSuspensionSchema
} from '../src/modules/tenants/tenants.schema'
import {
  assertUniqueSlug,
  buildTenantDraft,
  reactivateTenant,
  suspendTenant
} from '../src/modules/tenants/tenants.service'
import type { TenantContext, TenantRecord } from '../src/modules/tenants/tenants.types'

const USER_ID = '33333333-3333-4333-8333-333333333333'
const TENANT_ID = '11111111-1111-4111-8111-111111111111'
const NOW = new Date('2026-12-08T12:00:00.000Z')

const CONTEXT: TenantContext = { tenantId: TENANT_ID, userId: USER_ID }

function tenantInput(overrides: Record<string, unknown> = {}) {
  return parseOrThrow(createTenantSchema, {
    name: '  Maquis du Port ',
    slug: 'Maquis du Port',
    ...overrides
  })
}

function tenantRecord(overrides: Partial<TenantRecord> = {}): TenantRecord {
  return {
    id: TENANT_ID,
    slug: 'maquis-du-port',
    state: 'ACTIVE',
    ...overrides
  }
}

test('un tenant normalise son identifiant et prend les valeurs par défaut XOF', () => {
  const draft = buildTenantDraft(tenantInput(), CONTEXT, NOW)
  assert.equal(draft.name, 'Maquis du Port')
  assert.equal(draft.slug, 'maquis-du-port')
  assert.equal(draft.currency, 'XOF')
  assert.equal(draft.timezone, 'Africa/Porto-Novo')
  assert.equal(draft.state, 'ACTIVE')
  assert.equal(draft.createdByUserId, USER_ID)
  assert.equal(draft.createdAt.getTime(), NOW.getTime())
})

test('un identifiant réservé ou trop court est refusé', () => {
  assert.throws(
    () => buildTenantDraft(tenantInput({ slug: 'admin' }), CONTEXT, NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
  assert.throws(
    () => buildTenantDraft(tenantInput({ slug: 'ab' }), CONTEXT, NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('une devise non prise en charge ou un fuseau invalide est refusé', () => {
  assert.throws(
    () => buildTenantDraft(tenantInput({ currency: 'GBP' }), CONTEXT, NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
  const input = parseOrThrow(createTenantSchema, {
    name: 'Maquis du Port',
    slug: 'maquis-du-port',
    timezone: 'Mars/Olympus'
  })
  assert.throws(
    () => buildTenantDraft(input, CONTEXT, NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('un fuseau IANA valide est conservé', () => {
  const input = tenantInput({ timezone: 'Africa/Abidjan' })
  const draft = buildTenantDraft(input, CONTEXT, NOW)
  assert.equal(draft.timezone, 'Africa/Abidjan')
})

test('un identifiant déjà pris est refusé sans tenir compte de la casse', () => {
  assert.throws(
    () => assertUniqueSlug('Maquis du Port', ['maquis-du-port']),
    (error: unknown) => (error as { code?: string }).code === 'CONFLICT'
  )
  assert.doesNotThrow(() => assertUniqueSlug('Maquis du Port', ['autre-maquis']))
})

test('suspendre un tenant exige un motif et conserve l auteur', () => {
  const input = parseOrThrow(tenantSuspensionSchema, { reason: 'Impayé' })
  const result = suspendTenant(tenantRecord(), input, USER_ID, NOW)
  assert.equal(result.state, 'SUSPENDED')
  assert.equal(result.reason, 'Impayé')
  assert.equal(result.suspendedByUserId, USER_ID)
  assert.equal(result.suspendedAt.getTime(), NOW.getTime())
})

test('un tenant déjà suspendu ne peut pas être resuspendu', () => {
  const input = parseOrThrow(tenantSuspensionSchema, { reason: 'Impayé' })
  assert.throws(
    () => suspendTenant(tenantRecord({ state: 'SUSPENDED' }), input, USER_ID, NOW),
    (error: unknown) => (error as { code?: string }).code === 'CONFLICT'
  )
})

test('un tenant suspendu peut être réactivé, un tenant actif non', () => {
  const reactivated = reactivateTenant(
    tenantRecord({ state: 'SUSPENDED' }),
    USER_ID,
    NOW
  )
  assert.equal(reactivated.state, 'ACTIVE')
  assert.equal(reactivated.reactivatedByUserId, USER_ID)

  assert.throws(
    () => reactivateTenant(tenantRecord(), USER_ID, NOW),
    (error: unknown) => (error as { code?: string }).code === 'CONFLICT'
  )
})
