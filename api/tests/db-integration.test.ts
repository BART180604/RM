import assert from 'node:assert/strict'
import test from 'node:test'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../generated/prisma/client'
import { createPrismaTenantRepository } from '../src/infrastructure/tenants/prisma-tenant-repository'
import { createPrismaUserRepository } from '../src/infrastructure/users/prisma-user-repository'
import { buildTenantDraft } from '../src/modules/tenants/tenants.service'

const DATABASE_URL = process.env.DATABASE_URL_TEST

async function canConnect(): Promise<boolean> {
  if (!DATABASE_URL) return false
  const adapter = new PrismaPg({ connectionString: DATABASE_URL })
  const db = new PrismaClient({ adapter })
  try {
    await db.$queryRaw`SELECT 1`
    await db.$disconnect()
    return true
  } catch {
    await db.$disconnect().catch(() => undefined)
    return false
  }
}

class Rollback extends Error {}

test('intégration DB (rollback): tenant + invitation scoped tenant', async (t) => {
  if (!(await canConnect())) {
    t.skip('DATABASE_URL_TEST indisponible (test DB ignoré)')
    return
  }

  const adapter = new PrismaPg({ connectionString: DATABASE_URL! })
  const db = new PrismaClient({ adapter })

  try {
    await db.$transaction(async (tx) => {
      const tdb = tx as unknown as PrismaClient
      const tenantRepo = createPrismaTenantRepository(tdb)
      const userRepo = createPrismaUserRepository(tdb)

      const draft = buildTenantDraft(
        { name: 'Integration Test', slug: `integration-${Date.now()}` },
        { tenantId: '00000000-0000-0000-0000-000000000000', userId: '00000000-0000-0000-0000-000000000001' }
      )
      const tenant = await tenantRepo.create(draft)
      assert.equal(typeof tenant.id, 'string')

      const found = await tenantRepo.findById(tenant.id)
      assert.equal(found?.state, 'ACTIVE')

      await tenantRepo.suspend(tenant.id, {
        tenantId: tenant.id,
        state: 'SUSPENDED',
        reason: 'test integration',
        suspendedAt: new Date(),
        suspendedByUserId: '00000000-0000-0000-0000-000000000001'
      })
      const suspended = await tenantRepo.findById(tenant.id)
      assert.equal(suspended?.state, 'SUSPENDED')

      const invited = await userRepo.invite({
        tenantId: tenant.id,
        establishmentId: null,
        name: 'Awa Test',
        email: `awa-${Date.now()}@example.test`,
        phone: null,
        role: 'WAITER',
        status: 'ACTIVE',
        mustChangePassword: true,
        invitedByUserId: '00000000-0000-0000-0000-000000000001',
        invitedAt: new Date()
      })
      assert.equal(typeof invited.id, 'string')

      const countOwners = await userRepo.countActiveOwners(tenant.id)
      assert.equal(countOwners, 0) // invitation WAITER only

      // isolation: autre tenant ne voit pas
      const other = await userRepo.findMembershipById('00000000-0000-0000-0000-00000000dead', invited.id)
      assert.equal(other, null)

      throw new Rollback('rollback')
    })
  } catch (error) {
    if (!(error instanceof Rollback)) throw error
  } finally {
    await db.$disconnect()
  }
})

test('intégration DB (rollback): membership rôles/suspension/révocation + protection dernier OWNER', async (t) => {
  if (!(await canConnect())) {
    t.skip('DATABASE_URL_TEST indisponible (test DB ignoré)')
    return
  }

  const adapter = new PrismaPg({ connectionString: DATABASE_URL! })
  const db = new PrismaClient({ adapter })

  try {
    await db.$transaction(async (tx) => {
      const tdb = tx as unknown as PrismaClient
      const tenantRepo = createPrismaTenantRepository(tdb)
      const userRepo = createPrismaUserRepository(tdb)

      const draft = buildTenantDraft(
        { name: 'Tenant Roles', slug: `roles-${Date.now()}` },
        { tenantId: '00000000-0000-0000-0000-000000000000', userId: '00000000-0000-0000-0000-000000000001' }
      )
      const tenant = await tenantRepo.create(draft)

      // seed rôles système + créer owner + manager
      await tdb.role.createMany({
        data: [
          { tenantId: tenant.id, name: 'OWNER', isSystem: true },
          { tenantId: tenant.id, name: 'MANAGER', isSystem: true },
          { tenantId: tenant.id, name: 'WAITER', isSystem: true }
        ],
        skipDuplicates: true
      })
      const ownerRole = await tdb.role.findUniqueOrThrow({ where: { tenantId_name: { tenantId: tenant.id, name: 'OWNER' } } })
      const managerRole = await tdb.role.findUniqueOrThrow({ where: { tenantId_name: { tenantId: tenant.id, name: 'MANAGER' } } })

      const owner = await tdb.user.create({ data: { name: 'Owner', email: `owner-${Date.now()}@example.test`, passwordHash: 'x'.repeat(60) } })
      const manager = await tdb.user.create({ data: { name: 'Manager', email: `manager-${Date.now()}@example.test`, passwordHash: 'x'.repeat(60) } })
      const ownerMembership = await tdb.membership.create({ data: { tenantId: tenant.id, userId: owner.id, roleId: ownerRole.id, status: 'ACTIVE' } })
      const managerMembership = await tdb.membership.create({ data: { tenantId: tenant.id, userId: manager.id, roleId: managerRole.id, status: 'ACTIVE' } })

      // suspension / réactivation manager (pas d'OWNER impacté)
      await userRepo.suspendMembership(tenant.id, managerMembership.id, { membershipId: managerMembership.id, status: 'SUSPENDED', reason: 'pause', suspendedAt: new Date(), suspendedByUserId: owner.id })
      const suspended = await userRepo.findMembershipById(tenant.id, managerMembership.id)
      assert.equal(suspended?.status, 'SUSPENDED')
      await userRepo.reactivateMembership(tenant.id, managerMembership.id, { membershipId: managerMembership.id, status: 'ACTIVE', reactivatedAt: new Date(), reactivatedByUserId: owner.id })
      const reactivated = await userRepo.findMembershipById(tenant.id, managerMembership.id)
      assert.equal(reactivated?.status, 'ACTIVE')

      // changement de rôle manager -> waiter
      await userRepo.changeMembershipRole(tenant.id, managerMembership.id, { membershipId: managerMembership.id, previousRole: 'MANAGER', role: 'WAITER', reason: 'réorganisation', changedAt: new Date(), changedByUserId: owner.id })
      const changed = await userRepo.findMembershipById(tenant.id, managerMembership.id)
      assert.equal(changed?.role, 'WAITER')

      // révocation manager : pas de suppression physique
      await userRepo.revokeMembership(tenant.id, managerMembership.id, { membershipId: managerMembership.id, status: 'REVOKED', reason: 'départ', revokedAt: new Date(), revokedByUserId: owner.id })
      const revoked = await tdb.membership.findUnique({ where: { id: managerMembership.id } })
      assert.equal(revoked?.status, 'REVOKED')
      assert.ok(revoked?.revokedAt instanceof Date)

      // protection dernier OWNER : la règle service refuse, la donnée DB reste intacte
      const activeOwners = await userRepo.countActiveOwners(tenant.id)
      assert.equal(activeOwners, 1)
      const ownerRow = await userRepo.findMembershipById(tenant.id, ownerMembership.id)
      assert.ok(ownerRow)
      const { suspendMembership, revokeMembership, changeMembershipRole } = await import('../src/modules/users/users.service')
      assert.throws(
        () => suspendMembership(ownerRow!, { reason: 'test' }, owner.id, activeOwners),
        (e: unknown) => (e as { message?: string }).message?.includes('dernier proprietaire') === true
      )
      assert.throws(
        () => revokeMembership(ownerRow!, { reason: 'test' }, owner.id, activeOwners),
        (e: unknown) => (e as { message?: string }).message?.includes('dernier proprietaire') === true
      )
      assert.throws(
        () => changeMembershipRole(ownerRow!, { role: 'MANAGER', reason: 'test' }, owner.id, activeOwners),
        (e: unknown) => (e as { message?: string }).message?.includes('dernier proprietaire') === true
      )

      const ownerAfter = await userRepo.findMembershipById(tenant.id, ownerMembership.id)
      assert.equal(ownerAfter?.status, 'ACTIVE')
      assert.equal(ownerAfter?.role, 'OWNER')

      // isolation tenant sur lecture
      const cross = await userRepo.findMembershipById('00000000-0000-0000-0000-00000000dead', ownerMembership.id)
      assert.equal(cross, null)

      throw new Rollback('rollback')
    })
  } catch (error) {
    if (!(error instanceof Rollback)) throw error
  } finally {
    await db.$disconnect()
  }
})
