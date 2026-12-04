import assert from 'node:assert/strict'
import test from 'node:test'
import { assertTenantOwns, requireTenant, type TenantContext } from '../src/shared/authorization/context'
import { tenantContextFromClaims } from '../src/shared/authorization/tokens'
import { parseOrThrow } from '../src/shared/validation/schemas'
import { createOrderSchema, orderTransitionSchema } from '../src/modules/orders/orders.schema'

const NOW = new Date('2026-11-30T12:00:00.000Z')
const TENANT_A = '11111111-1111-4111-8111-111111111111'
const TENANT_B = '22222222-2222-4222-8222-222222222222'
const ESTABLISHMENT_A = '33333333-3333-4333-8333-333333333333'
const USER_A = '44444444-4444-4444-8444-444444444444'

function contextFor(tenantId: string): TenantContext {
  return tenantContextFromClaims(
    {
      sub: USER_A,
      tenantId,
      establishmentId: ESTABLISHMENT_A,
      roles: ['OWNER'],
      sessionId: '55555555-5555-4555-8555-555555555555',
      tokenUse: 'access',
      exp: Math.floor(NOW.getTime() / 1000) + 900
    },
    NOW.getTime()
  )
}

test('une ressource de l autre tenant est refusée', () => {
  const contextA = contextFor(TENANT_A)
  assert.throws(
    () => assertTenantOwns(contextA, TENANT_B),
    (error: unknown) => (error as { code?: string }).code === 'TENANT_MISMATCH'
  )
  assert.doesNotThrow(() => assertTenantOwns(contextA, TENANT_A))
})

test('le contexte du token est utilisé sans repli sur une requête vide', () => {
  const context = contextFor(TENANT_A)
  assert.equal(requireTenant({ tenantContext: context } as never).tenantId, TENANT_A)
  assert.throws(
    () => requireTenant({} as never),
    (error: unknown) => (error as { code?: string }).code === 'TENANT_CONTEXT_MISSING'
  )
})

test('le corps de commande ne peut pas injecter un tenant', () => {
  assert.throws(
    () =>
      parseOrThrow(createOrderSchema, {
        tenantId: TENANT_B,
        channel: 'ON_SITE',
        idempotencyKey: 'cle-idempotente-2026',
        lines: [
          {
            productNameSnapshot: 'Jollof',
            unitPriceCents: 1500,
            quantity: 1,
            options: []
          }
        ]
      }),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('le statut de paiement n est pas saisissable directement', () => {
  assert.throws(
    () =>
      parseOrThrow(createOrderSchema, {
        channel: 'ON_SITE',
        paymentState: 'PAID',
        idempotencyKey: 'cle-idempotente-2026',
        lines: [
          {
            productNameSnapshot: 'Jollof',
            unitPriceCents: 1500,
            quantity: 1,
            options: []
          }
        ]
      }),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('la dimension paiement est refusée dans une transition manuelle', () => {
  assert.throws(
    () =>
      parseOrThrow(orderTransitionSchema, {
        dimension: 'PAYMENT',
        toState: 'PAID',
        reason: 'Paiement saisi manuellement'
      }),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})
