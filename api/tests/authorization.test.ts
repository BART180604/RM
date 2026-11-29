import assert from 'node:assert/strict'
import test from 'node:test'
import type { FastifyRequest } from 'fastify'
import { assertTenantOwns, requirePermission, requireTenant } from '../src/shared/authorization/context'
import { PERMISSIONS, permissionsForRole } from '../src/shared/authorization/permissions'

const tenantA = {
  tenantId: '11111111-1111-4111-8111-111111111111',
  establishmentId: null,
  userId: '22222222-2222-4222-8222-222222222222',
  permissions: permissionsForRole('COOK')
}

test('le propriétaire cumule toutes les permissions', () => {
  const owner = permissionsForRole('OWNER')
  for (const permission of PERMISSIONS) {
    assert.equal(owner.has(permission), true)
  }
})

test('la cuisine ne peut pas rembourser', () => {
  assert.equal(permissionsForRole('COOK').has('payments:refund'), false)
  assert.equal(permissionsForRole('COURIER').has('payments:confirm'), false)
})

test('une requête sans contexte tenant est refusée', () => {
  assert.throws(
    () => requireTenant({} as FastifyRequest),
    (error: unknown) => (error as { code?: string }).code === 'TENANT_CONTEXT_MISSING'
  )
})

test('une permission manquante est refusée', () => {
  assert.throws(
    () => requirePermission({ tenantContext: tenantA } as FastifyRequest, 'payments:refund'),
    (error: unknown) => (error as { code?: string }).code === 'FORBIDDEN'
  )
})

test('une ressource d\'un autre tenant est refusée', () => {
  const otherTenant = '33333333-3333-4333-8333-333333333333'
  assert.throws(
    () => assertTenantOwns(tenantA, otherTenant),
    (error: unknown) => (error as { code?: string }).code === 'TENANT_MISMATCH'
  )
})
