import assert from 'node:assert/strict'
import test from 'node:test'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../generated/prisma/client'
import { createPrismaTenantRepository } from '../src/infrastructure/tenants/prisma-tenant-repository'
import { createPrismaUserRepository } from '../src/infrastructure/users/prisma-user-repository'
import { createPrismaEstablishmentRepository } from '../src/infrastructure/establishments/prisma-establishment-repository'
import { createPrismaCatalogRepository } from '../src/infrastructure/catalog/prisma-catalog-repository'
import { createPrismaOrderRepository } from '../src/infrastructure/orders/prisma-order-repository'
import { createPrismaPaymentRepository } from '../src/infrastructure/payments/prisma-payment-repository'
import { createPrismaCashRepository } from '../src/infrastructure/cash/prisma-cash-repository'
import { createPrismaInventoryRepository } from '../src/infrastructure/inventory/prisma-inventory-repository'
import { createPrismaProductionRepository } from '../src/infrastructure/production/prisma-production-repository'
import { createPrismaDeliveryRepository } from '../src/infrastructure/deliveries/prisma-delivery-repository'
import { createPrismaExpenseRepository } from '../src/infrastructure/expenses/prisma-expense-repository'
import { createPrismaReservationRepository } from '../src/infrastructure/reservations/prisma-reservation-repository'
import { createPrismaCustomerRepository } from '../src/infrastructure/customers/prisma-customer-repository'
import { createPrismaServiceJournalReader } from '../src/infrastructure/analytics/prisma-service-journal-reader'
import { createPrismaAuthRepository } from '../src/infrastructure/identity/prisma-auth-repository'
import { createPrismaSiteRepository } from '../src/infrastructure/site/prisma-site-repository'
import { buildSiteDraft } from '../src/modules/site/site.service'
import { createPrismaMediaRepository } from '../src/infrastructure/media/prisma-media-repository'
import { buildMediaDraft } from '../src/modules/media/media.service'
import { buildServiceJournal, serviceDay } from '../src/modules/analytics/analytics.service'
import { buildTenantDraft } from '../src/modules/tenants/tenants.service'
import { buildOrderDraft, buildPublicOrderLines } from '../src/modules/orders/orders.service'
import { deriveTrackingToken, hashOpaqueToken } from '../src/shared/utils/opaque-token'
import { applyStockMovement, buildStockMovement } from '../src/modules/inventory/inventory.service'
import { buildProductionPlan, confirmProductionPlan } from '../src/modules/production/production.service'
import {
  assignCourier as assignCourierRule,
  buildDeliveryDraft,
  transitionDelivery as transitionDeliveryRule
} from '../src/modules/deliveries/deliveries.service'
import { buildExpenseDraft, cancelExpense as cancelExpenseRule } from '../src/modules/expenses/expenses.service'
import {
  assignTable as assignReservationTable,
  buildReservationDraft,
  buildTableDraft,
  buildZoneDraft,
  transitionReservation as transitionReservationRule
} from '../src/modules/reservations/reservations.service'
import {
  anonymizeCustomer as anonymizeCustomerRule,
  applyCustomerUpdate,
  buildCustomerDraft,
  matchesCustomerQuery
} from '../src/modules/customers/customers.service'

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

const TEST_ACTOR_ID = '00000000-0000-0000-0000-000000000001'

/** Les audits référencent l'acteur : il doit exister, même dans un test en rollback. */
async function ensureActor(db: PrismaClient, id = TEST_ACTOR_ID): Promise<string> {
  await db.user.upsert({
    where: { id },
    update: {},
    create: {
      id,
      name: 'Acteur Test',
      email: `acteur-${id}@example.test`,
      passwordHash: 'x'.repeat(60)
    }
  })
  return id
}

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
      await ensureActor(tdb)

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

      // Journal d'audit : chaque action sensible laisse une trace tenant-scopée.
      const auditedActions = (
        await tdb.auditLog.findMany({ where: { tenantId: tenant.id }, select: { action: true } })
      ).map((entry) => entry.action).sort()
      assert.deepEqual(auditedActions, ['MEMBERSHIP_INVITED', 'TENANT_SUSPENDED'])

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
        (e: unknown) => (e as { message?: string }).message?.includes('dernier propriétaire') === true
      )
      assert.throws(
        () => revokeMembership(ownerRow!, { reason: 'test' }, owner.id, activeOwners),
        (e: unknown) => (e as { message?: string }).message?.includes('dernier propriétaire') === true
      )
      assert.throws(
        () => changeMembershipRole(ownerRow!, { role: 'MANAGER', reason: 'test' }, owner.id, activeOwners),
        (e: unknown) => {
          const msg = (e as { message?: string }).message ?? ''
          return msg.includes('propriétaire') && msg.length > 0
        }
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

test('intégration DB (rollback): établissement isolation tenant + désactivation protégée', async (t) => {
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
      const estRepo = createPrismaEstablishmentRepository(tdb)
      await ensureActor(tdb)

      const draft = buildTenantDraft(
        { name: 'Tenant Etab', slug: `etab-${Date.now()}` },
        { tenantId: '00000000-0000-0000-0000-000000000000', userId: '00000000-0000-0000-0000-000000000001' }
      )
      const tenant = await tenantRepo.create(draft)

      const a = await estRepo.create({
        tenantId: tenant.id,
        name: 'A',
        address: null,
        phone: null,
        taxRateBps: 0,
        openingHours: null,
        isActive: true,
        createdByUserId: '00000000-0000-0000-0000-000000000001',
        createdAt: new Date()
      })
      const b = await estRepo.create({
        tenantId: tenant.id,
        name: 'B',
        address: null,
        phone: null,
        taxRateBps: 0,
        openingHours: null,
        isActive: true,
        createdByUserId: '00000000-0000-0000-0000-000000000001',
        createdAt: new Date()
      })

      assert.equal(await estRepo.countActive(tenant.id), 2)
      await estRepo.deactivate(tenant.id, a.id, {
        establishmentId: a.id,
        isActive: false,
        reason: 'fermeture',
        deactivatedAt: new Date(),
        deactivatedByUserId: '00000000-0000-0000-0000-000000000001'
      })
      const aRow = await estRepo.findById(tenant.id, a.id)
      assert.equal(aRow?.isActive, false)

      // isolation tenant
      const cross = await estRepo.findById('00000000-0000-0000-0000-00000000dead', b.id)
      assert.equal(cross, null)

      // protection dernier actif (règle service) - DB still has b active
      const activeCount = await estRepo.countActive(tenant.id)
      assert.equal(activeCount, 1)
      const bRow = await estRepo.findById(tenant.id, b.id)
      assert.ok(bRow)
      const { deactivateEstablishment } = await import('../src/modules/establishments/establishments.service')
      assert.throws(() => deactivateEstablishment(bRow!, activeCount, { reason: 'test' }, '00000000-0000-0000-0000-000000000001'))

      throw new Rollback('rollback')
    })
  } catch (error) {
    if (!(error instanceof Rollback)) throw error
  } finally {
    await db.$disconnect()
  }
})

test('intégration DB (rollback): catalogue (catégorie/produit/modificateurs) isolation tenant', async (t) => {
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
      const estRepo = createPrismaEstablishmentRepository(tdb)
      const catalogRepo = createPrismaCatalogRepository(tdb)
      await ensureActor(tdb)

      const draft = buildTenantDraft(
        { name: 'Tenant Menu', slug: `menu-${Date.now()}` },
        { tenantId: '00000000-0000-0000-0000-000000000000', userId: '00000000-0000-0000-0000-000000000001' }
      )
      const tenant = await tenantRepo.create(draft)
      const est = await estRepo.create({
        tenantId: tenant.id,
        name: 'Salle',
        address: null,
        phone: null,
        taxRateBps: 0,
        openingHours: null,
        isActive: true,
        createdByUserId: '00000000-0000-0000-0000-000000000001',
        createdAt: new Date()
      })

      const category = await tdb.category.create({
        data: { tenantId: tenant.id, establishmentId: est.id, name: 'Plats', sortOrder: 1, isOpen: true },
        select: { id: true }
      })
      const category2 = await tdb.category.create({
        data: { tenantId: tenant.id, establishmentId: est.id, name: 'Boissons', sortOrder: 2, isOpen: true },
        select: { id: true }
      })

      const created = await catalogRepo.createProduct({
        tenantId: tenant.id,
        establishmentId: est.id,
        categoryId: category.id,
        name: 'Poulet DG',
        description: null,
        photoUrl: null,
        priceCents: 3500,
        costCents: 1200,
        prepTimeMinutes: 25,
        allergens: null,
        isAvailable: true,
        disabledReason: null,
        modifierGroups: [
          {
            name: 'Piment',
            isRequired: true,
            minSelections: 1,
            maxSelections: 1,
            options: [
              { name: 'Doux', priceDeltaCents: 0 },
              { name: 'Fort', priceDeltaCents: 100 }
            ]
          }
        ],
        createdByUserId: '00000000-0000-0000-0000-000000000001',
        createdAt: new Date()
      })
      assert.ok(created.id)

      const names = await catalogRepo.listProductNamesByCategory(tenant.id, est.id, category.id)
      assert.deepEqual(names, ['Poulet DG'])

      // disponibilité
      await catalogRepo.applyProductAvailabilityChange(tenant.id, est.id, {
        productId: created.id,
        previousAvailability: true,
        isAvailable: false,
        reason: 'Rupture',
        actorId: '00000000-0000-0000-0000-000000000001',
        changedAt: new Date()
      })
      const availability = await catalogRepo.findProductAvailability(tenant.id, est.id, created.id)
      assert.equal(availability?.isAvailable, false)
      assert.equal(availability?.disabledReason, 'Rupture')

      // remise en service
      await catalogRepo.applyProductAvailabilityChange(tenant.id, est.id, {
        productId: created.id,
        previousAvailability: false,
        isAvailable: true,
        reason: null,
        actorId: '00000000-0000-0000-0000-000000000001',
        changedAt: new Date()
      })

      // fermeture catégorie (aucun plat dispo dans category2)
      await catalogRepo.closeCategory(tenant.id, est.id, {
        categoryId: category2.id,
        reason: 'Fin service',
        actorId: '00000000-0000-0000-0000-000000000001',
        closedAt: new Date()
      })
      const cats = await catalogRepo.listCategories(tenant.id, est.id)
      const closed = cats.find((c) => c.id === category2.id)
      assert.equal(closed?.isOpen, false)

      // isolation tenant
      const cross = await catalogRepo.findProductAvailability('00000000-0000-0000-0000-00000000dead', est.id, created.id)
      assert.equal(cross, null)

      throw new Rollback('rollback')
    })
  } catch (error) {
    if (!(error instanceof Rollback)) throw error
  } finally {
    await db.$disconnect()
  }
})

test('intégration DB (rollback): commande snapshot + idempotence + transition isolation tenant', async (t) => {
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
      const estRepo = createPrismaEstablishmentRepository(tdb)
      const orderRepo = createPrismaOrderRepository(tdb)

      const draft = buildTenantDraft(
        { name: 'Tenant Cmd', slug: `cmd-${Date.now()}` },
        { tenantId: '00000000-0000-0000-0000-000000000000', userId: '00000000-0000-0000-0000-000000000001' }
      )
      const tenant = await tenantRepo.create(draft)
      const est = await estRepo.create({
        tenantId: tenant.id,
        name: 'Salle',
        address: null,
        phone: null,
        taxRateBps: 0,
        openingHours: null,
        isActive: true,
        createdByUserId: '00000000-0000-0000-0000-000000000001',
        createdAt: new Date()
      })
      const user = await tdb.user.create({ data: { name: 'Cmd User', email: `cmd-${Date.now()}@example.test`, passwordHash: 'x'.repeat(60) } })

      const orderDraft = {
        tenantId: tenant.id,
        establishmentId: est.id,
        createdByUserId: user.id,
        channel: 'ON_SITE' as const,
        requestedFor: null,
        notes: null,
        currency: 'XOF' as const,
        idempotencyKey: 'order-key-1',
        lines: [
          {
            productId: null,
            productNameSnapshot: 'Poulet',
            variantNameSnapshot: null,
            unitPriceCents: 1500,
            quantity: 2,
            instruction: null,
            options: [{ groupNameSnapshot: 'Sauce', optionNameSnapshot: 'Piment', priceDeltaCents: 100 }],
            lineTotalCents: 3200
          }
        ],
        subtotalCents: 3200,
        discountCents: 0,
        taxCents: 0,
        tipCents: 0,
        totalCents: 3200,
        states: {
          orderState: 'DRAFT' as const,
          preparationState: 'TO_PREPARE' as const,
          fulfilmentState: 'TO_HAND_OVER' as const,
          paymentState: 'UNPAID' as const
        }
      }

      const created = await orderRepo.create(orderDraft)
      const again = await orderRepo.create(orderDraft)
      assert.equal(again.id, created.id) // idempotence

      const row = await tdb.order.findUnique({ where: { id: created.id }, include: { items: { include: { options: true } } } })
      assert.equal(row?.items[0].productNameSnapshot, 'Poulet')
      assert.equal(row?.items[0].options[0].optionNameSnapshot, 'Piment')
      assert.equal(row?.totalCents, 3200)

      await orderRepo.applyTransition(tenant.id, est.id, created.id, {
        next: { orderState: 'CONFIRMED', preparationState: 'TO_PREPARE', fulfilmentState: 'TO_HAND_OVER', paymentState: 'UNPAID' },
        history: { dimension: 'ORDER', fromState: 'DRAFT', toState: 'CONFIRMED', reason: 'Validation', actorId: user.id, createdAt: new Date() }
      })
      const after = await orderRepo.findById(tenant.id, est.id, created.id)
      assert.equal(after?.orderState, 'CONFIRMED')

      const orderAudits = (
        await tdb.auditLog.findMany({
          where: { tenantId: tenant.id, entityId: created.id },
          select: { action: true }
        })
      ).map((entry) => entry.action).sort()
      assert.deepEqual(orderAudits, ['ORDER_CREATED', 'ORDER_TRANSITION'])

      // Lecture : liste et détail restent bornés à l'établissement.
      const summaries = await orderRepo.list(tenant.id, est.id, { limit: 10 })
      assert.equal(summaries.some((entry) => entry.id === created.id), true)
      const detail = await orderRepo.findDetail(tenant.id, est.id, created.id)
      assert.equal(detail?.lines.length, 1)
      assert.equal(detail?.lines[0]?.options[0]?.optionName, 'Piment')
      assert.equal(
        await orderRepo.findDetail(
          tenant.id,
          '00000000-0000-0000-0000-00000000dead',
          created.id
        ),
        null
      )

      // isolation tenant
      const cross = await orderRepo.findById('00000000-0000-0000-0000-00000000dead', est.id, created.id)
      assert.equal(cross, null)

      throw new Rollback('rollback')
    })
  } catch (error) {
    if (!(error instanceof Rollback)) throw error
  } finally {
    await db.$disconnect()
  }
})

test('intégration DB (rollback): paiement idempotent + confirmation cash + état commande + isolation', async (t) => {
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
      const estRepo = createPrismaEstablishmentRepository(tdb)
      const orderRepo = createPrismaOrderRepository(tdb)
      const paymentRepo = createPrismaPaymentRepository(tdb)

      const draft = buildTenantDraft(
        { name: 'Tenant Pay', slug: `pay-${Date.now()}` },
        { tenantId: '00000000-0000-0000-0000-000000000000', userId: '00000000-0000-0000-0000-000000000001' }
      )
      const tenant = await tenantRepo.create(draft)
      const est = await estRepo.create({
        tenantId: tenant.id,
        name: 'Salle',
        address: null,
        phone: null,
        taxRateBps: 0,
        openingHours: null,
        isActive: true,
        createdByUserId: '00000000-0000-0000-0000-000000000001',
        createdAt: new Date()
      })
      const user = await tdb.user.create({ data: { name: 'Pay User', email: `pay-${Date.now()}@example.test`, passwordHash: 'x'.repeat(60) } })

      const order = await orderRepo.create({
        tenantId: tenant.id,
        establishmentId: est.id,
        createdByUserId: user.id,
        channel: 'ON_SITE',
        requestedFor: null,
        notes: null,
        currency: 'XOF',
        idempotencyKey: 'order-pay-1',
        lines: [{ productId: null, productNameSnapshot: 'Riz', variantNameSnapshot: null, unitPriceCents: 2000, quantity: 1, instruction: null, options: [], lineTotalCents: 2000 }],
        subtotalCents: 2000,
        discountCents: 0,
        taxCents: 0,
        tipCents: 0,
        totalCents: 2000,
        states: { orderState: 'DRAFT', preparationState: 'TO_PREPARE', fulfilmentState: 'TO_HAND_OVER', paymentState: 'UNPAID' }
      })

      const payDraft = {
        tenantId: tenant.id,
        establishmentId: est.id,
        orderId: order.id,
        cashSessionId: null,
        method: 'CASH' as const,
        amountCents: 2000,
        status: 'PENDING' as const,
        providerReference: null,
        confirmedAt: null,
        createdByUserId: user.id,
        createdAt: new Date(),
        idempotencyKey: 'pay-key-1'
      }
      const p1 = await paymentRepo.createPayment(payDraft)
      const p2 = await paymentRepo.createPayment(payDraft)
      assert.equal(p2.id, p1.id)

      await paymentRepo.confirmPayment(tenant.id, est.id, p1.id, {
        status: 'CONFIRMED',
        providerReference: null,
        confirmedAt: new Date(),
        confirmedByUserId: user.id
      })
      const after = await orderRepo.findById(tenant.id, est.id, order.id)
      assert.equal(after?.paymentState, 'PAID')

      // isolation tenant
      const cross = await paymentRepo.findPaymentById('00000000-0000-0000-0000-00000000dead', p1.id)
      assert.equal(cross, null)

      throw new Rollback('rollback')
    })
  } catch (error) {
    if (!(error instanceof Rollback)) throw error
  } finally {
    await db.$disconnect()
  }
})

test('intégration DB (rollback): caisse ouverture/clôture + rattachement paiement espèces + isolation', async (t) => {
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
      const estRepo = createPrismaEstablishmentRepository(tdb)
      const orderRepo = createPrismaOrderRepository(tdb)
      const paymentRepo = createPrismaPaymentRepository(tdb)
      const cashRepo = createPrismaCashRepository(tdb)

      const tenant = await tenantRepo.create(buildTenantDraft(
        { name: 'Tenant Cash', slug: `cash-${Date.now()}` },
        { tenantId: '00000000-0000-0000-0000-000000000000', userId: '00000000-0000-0000-0000-000000000001' }
      ))
      const est = await estRepo.create({
        tenantId: tenant.id,
        name: 'Salle',
        address: null,
        phone: null,
        taxRateBps: 0,
        openingHours: null,
        isActive: true,
        createdByUserId: '00000000-0000-0000-0000-000000000001',
        createdAt: new Date()
      })
      const user = await tdb.user.create({ data: { name: 'Cash User', email: `cash-${Date.now()}@example.test`, passwordHash: 'x'.repeat(60) } })

      const session = await cashRepo.openSession({
        tenantId: tenant.id,
        establishmentId: est.id,
        openedByUserId: user.id,
        openingAmountCents: 10000,
        status: 'OPEN',
        openedAt: new Date(Date.now() - 60_000)
      })

      // garde doublon session ouverte
      await assert.rejects(
        cashRepo.openSession({ tenantId: tenant.id, establishmentId: est.id, openedByUserId: user.id, openingAmountCents: 5000, status: 'OPEN', openedAt: new Date() }),
        (e: unknown) => (e as { message?: string }).message?.includes('déjà ouverte') === true
      )

      const order = await orderRepo.create({
        tenantId: tenant.id,
        establishmentId: est.id,
        createdByUserId: user.id,
        channel: 'ON_SITE',
        requestedFor: null,
        notes: null,
        currency: 'XOF',
        idempotencyKey: 'order-cash-1',
        lines: [{ productId: null, productNameSnapshot: 'Café', variantNameSnapshot: null, unitPriceCents: 500, quantity: 1, instruction: null, options: [], lineTotalCents: 500 }],
        subtotalCents: 500, discountCents: 0, taxCents: 0, tipCents: 0, totalCents: 500,
        states: { orderState: 'DRAFT', preparationState: 'TO_PREPARE', fulfilmentState: 'TO_HAND_OVER', paymentState: 'UNPAID' }
      })

      const payment = await paymentRepo.createPayment({
        tenantId: tenant.id,
        establishmentId: est.id,
        orderId: order.id,
        cashSessionId: null,
        method: 'CASH',
        amountCents: 500,
        status: 'PENDING',
        providerReference: null,
        confirmedAt: null,
        createdByUserId: user.id,
        createdAt: new Date(),
        idempotencyKey: 'cash-pay-1'
      })
      await paymentRepo.confirmPayment(tenant.id, est.id, payment.id, {
        status: 'CONFIRMED', providerReference: null, confirmedAt: new Date(), confirmedByUserId: user.id
      })
      const payRow = await tdb.payment.findUnique({ where: { id: payment.id }, select: { cashSessionId: true } })
      assert.equal(payRow?.cashSessionId, session.id)

      const found = await cashRepo.findSessionById(tenant.id, est.id, session.id)
      assert.ok(found)
      const flow = await cashRepo.getCashFlow(tenant.id, est.id, found!)
      assert.equal(flow.openingAmountCents, 10000)
      assert.equal(flow.confirmedCashPaymentsCents, 500)

      await cashRepo.closeSession(tenant.id, est.id, session.id, {
        expectedAmountCents: 10500,
        countedAmountCents: 10500,
        varianceCents: 0,
        varianceReason: null,
        status: 'CLOSED',
        closedAt: new Date(),
        closedByUserId: user.id
      })
      const closed = await cashRepo.findSessionById(tenant.id, est.id, session.id)
      assert.equal(closed?.status, 'CLOSED')

      // isolation tenant
      const cross = await cashRepo.findSessionById('00000000-0000-0000-0000-00000000dead', est.id, session.id)
      assert.equal(cross, null)

      throw new Rollback('rollback')
    })
  } catch (error) {
    if (!(error instanceof Rollback)) throw error
  } finally {
    await db.$disconnect()
  }
})

test('intégration DB (rollback): stock mouvement/comptage + production plan/lot/perte isolation tenant', async (t) => {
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
      const estRepo = createPrismaEstablishmentRepository(tdb)
      const inventoryRepo = createPrismaInventoryRepository(tdb)
      const productionRepo = createPrismaProductionRepository(tdb)

      const tenant = await tenantRepo.create(buildTenantDraft(
        { name: 'Tenant Stock', slug: `stock-${Date.now()}` },
        { tenantId: '00000000-0000-0000-0000-000000000000', userId: '00000000-0000-0000-0000-000000000001' }
      ))
      const est = await estRepo.create({
        tenantId: tenant.id,
        name: 'Salle',
        address: null,
        phone: null,
        taxRateBps: 0,
        openingHours: null,
        isActive: true,
        createdByUserId: '00000000-0000-0000-0000-000000000001',
        createdAt: new Date()
      })
      const user = await tdb.user.create({ data: { name: 'Stock User', email: `stock-${Date.now()}@example.test`, passwordHash: 'x'.repeat(60) } })
      const context = { tenantId: tenant.id, establishmentId: est.id, userId: user.id }

      // stock
      const ingredient = await tdb.ingredient.create({
        data: { tenantId: tenant.id, name: 'Riz', unit: 'kg', quantityOnHand: 0, alertThreshold: 1, costPerUnitCents: 500 }
      })
      const intakeDraft = buildStockMovement(
        { ingredientId: ingredient.id, type: 'INTAKE', quantity: 10, reason: 'Livraison' },
        context
      )
      const intakeCurrent = await inventoryRepo.findIngredientQuantity(tenant.id, ingredient.id)
      assert.equal(intakeCurrent, 0)
      await inventoryRepo.recordMovement(intakeDraft, 0, applyStockMovement(0, intakeDraft))
      assert.equal(await inventoryRepo.findIngredientQuantity(tenant.id, ingredient.id), 10)

      const lossDraft = buildStockMovement(
        { ingredientId: ingredient.id, type: 'LOSS', quantity: 2, reason: 'Perte constatée' },
        context
      )
      await inventoryRepo.recordMovement(lossDraft, 10, applyStockMovement(10, lossDraft))
      assert.equal(await inventoryRepo.findIngredientQuantity(tenant.id, ingredient.id), 8)

      // isolation ingrédient
      assert.equal(await inventoryRepo.findIngredientQuantity('00000000-0000-0000-0000-00000000dead', ingredient.id), null)

      // production (produit + catégorie)
      const category = await tdb.category.create({
        data: { tenantId: tenant.id, establishmentId: est.id, name: 'Plats', sortOrder: 1, isOpen: true },
        select: { id: true }
      })
      const product = await tdb.product.create({
        data: { tenantId: tenant.id, establishmentId: est.id, categoryId: category.id, name: 'Attiéké', priceCents: 2500 },
        select: { id: true }
      })

      const planDraft = buildProductionPlan(
        {
          productId: product.id,
          serviceDate: '2026-12-19',
          serviceLabel: 'Déjeuner',
          targetQuantity: 12,
          suggestedQuantity: 10,
          suggestionSources: ['ventes']
        },
        context
      )
      const plan = await productionRepo.createPlan(planDraft)
      const foundPlan = await productionRepo.findPlan(tenant.id, est.id, plan.id)
      assert.ok(foundPlan)
      const confirmation = confirmProductionPlan(foundPlan!, 12, user.id)
      await productionRepo.confirmPlan(tenant.id, est.id, plan.id, confirmation)
      const confirmed = await productionRepo.findPlan(tenant.id, est.id, plan.id)
      assert.ok(confirmed?.confirmedAt)

      const batch = await productionRepo.recordBatch({
        tenantId: tenant.id,
        establishmentId: est.id,
        planId: plan.id,
        productId: product.id,
        producedQuantity: 12,
        preparedAt: new Date(),
        bestBeforeAt: new Date(Date.now() + 86_400_000),
        producedByUserId: user.id,
        createdAt: new Date()
      })
      const waste = await productionRepo.declareWaste({
        tenantId: tenant.id,
        establishmentId: est.id,
        productId: product.id,
        batchId: batch.id,
        quantity: 1,
        reason: 'OVERPRODUCTION',
        estimatedValueCents: 2500,
        declaredByUserId: user.id,
        declaredAt: new Date()
      })
      assert.ok(batch.id)
      assert.ok(waste.id)

      // isolation plan
      assert.equal(await productionRepo.findPlan('00000000-0000-0000-0000-00000000dead', est.id, plan.id), null)

      throw new Rollback('rollback')
    })
  } catch (error) {
    if (!(error instanceof Rollback)) throw error
  } finally {
    await db.$disconnect()
  }
})

test('intégration DB (rollback): livraison idempotente, preuve, historique et isolation tenant', async (t) => {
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
      const estRepo = createPrismaEstablishmentRepository(tdb)
      const orderRepo = createPrismaOrderRepository(tdb)
      const deliveryRepo = createPrismaDeliveryRepository(tdb)

      const tenant = await tenantRepo.create(buildTenantDraft(
        { name: 'Tenant Livraison', slug: `liv-${Date.now()}` },
        { tenantId: '00000000-0000-0000-0000-000000000000', userId: '00000000-0000-0000-0000-000000000001' }
      ))
      const est = await estRepo.create({
        tenantId: tenant.id,
        name: 'Salle',
        address: null,
        phone: null,
        taxRateBps: 0,
        openingHours: null,
        isActive: true,
        createdByUserId: '00000000-0000-0000-0000-000000000001',
        createdAt: new Date()
      })
      const user = await tdb.user.create({ data: { name: 'Livraison User', email: `liv-${Date.now()}@example.test`, passwordHash: 'x'.repeat(60) } })
      const role = await tdb.role.create({ data: { tenantId: tenant.id, name: 'COURIER', isSystem: true } })
      await tdb.membership.create({ data: { tenantId: tenant.id, userId: user.id, roleId: role.id, status: 'ACTIVE' } })
      const context = { tenantId: tenant.id, establishmentId: est.id, userId: user.id }

      const order = await orderRepo.create({
        tenantId: tenant.id,
        establishmentId: est.id,
        createdByUserId: user.id,
        channel: 'DELIVERY',
        requestedFor: null,
        notes: null,
        currency: 'XOF',
        idempotencyKey: 'order-liv-1',
        lines: [{ productId: null, productNameSnapshot: 'Riz', variantNameSnapshot: null, unitPriceCents: 2500, quantity: 1, instruction: null, options: [], lineTotalCents: 2500 }],
        subtotalCents: 2500,
        discountCents: 0,
        taxCents: 0,
        tipCents: 0,
        totalCents: 2500,
        states: { orderState: 'CONFIRMED', preparationState: 'TO_PREPARE', fulfilmentState: 'TO_HAND_OVER', paymentState: 'UNPAID' }
      })

      const draft = buildDeliveryDraft({
        orderId: order.id,
        destination: 'Quartier Gbégamey',
        phone: '+229 01 23 45 67 89',
        landmarks: 'Près du marché',
        instructions: 'Appeler en arrivant',
        feeCents: 500,
        idempotencyKey: 'delivery-key-1'
      }, context)
      const created = await deliveryRepo.create(draft)
      const again = await deliveryRepo.create(draft)
      assert.equal(again.id, created.id) // idempotence

      const stop = await tdb.deliveryStop.findFirst({ where: { tenantId: tenant.id, deliveryId: created.id } })
      assert.equal(stop?.destination, 'Quartier Gbégamey')
      assert.equal(stop?.phone, '2290123456789')
      const deliveryRow = await tdb.delivery.findUnique({ where: { id: created.id } })
      assert.equal(deliveryRow?.feeCents, 500)
      assert.equal(deliveryRow?.createdById, user.id)

      const orderAfterCreate = await orderRepo.findById(tenant.id, est.id, order.id)
      assert.equal(orderAfterCreate?.fulfilmentState, 'TO_ASSIGN')

      const found = await deliveryRepo.findDelivery(tenant.id, est.id, created.id)
      assert.ok(found)
      assert.equal(found?.state, 'TO_ASSIGN')
      const assignment = assignCourierRule(found!, user.id, user.id)
      await deliveryRepo.assignCourier(tenant.id, est.id, created.id, assignment)
      const assigned = await deliveryRepo.findDelivery(tenant.id, est.id, created.id)
      assert.equal(assigned?.state, 'ASSIGNED')
      assert.equal(assigned?.courierId, user.id)

      await deliveryRepo.appendTransition(tenant.id, est.id, created.id, transitionDeliveryRule(assigned!, { toState: 'EN_ROUTE', note: 'Départ du coursier' }, user.id), user.id)
      const enRoute = await deliveryRepo.findDelivery(tenant.id, est.id, created.id)
      assert.equal(enRoute?.state, 'EN_ROUTE')
      assert.equal((await orderRepo.findById(tenant.id, est.id, order.id))?.fulfilmentState, 'EN_ROUTE')

      await deliveryRepo.appendTransition(tenant.id, est.id, created.id, transitionDeliveryRule(enRoute!, {
        toState: 'DELIVERED',
        proof: { type: 'CODE', value: '5680' }
      }, user.id), user.id)
      const delivered = await tdb.delivery.findUnique({ where: { id: created.id } })
      assert.equal(delivered?.state, 'DELIVERED')
      assert.equal(delivered?.proofType, 'CODE')
      assert.equal(delivered?.proofValue, '5680')
      assert.ok(delivered?.deliveredAt)
      assert.equal((await orderRepo.findById(tenant.id, est.id, order.id))?.fulfilmentState, 'DELIVERED')

      const events = await tdb.deliveryEvent.count({ where: { tenantId: tenant.id, deliveryId: created.id } })
      assert.equal(events, 3) // PICKED_UP, DEPARTED, DELIVERED
      const history = await tdb.orderStatusHistory.count({ where: { tenantId: tenant.id, orderId: order.id, dimension: 'FULFILMENT' } })
      assert.equal(history, 3)

      // isolation tenant / établissement
      assert.equal(await deliveryRepo.findDelivery('00000000-0000-0000-0000-00000000dead', est.id, created.id), null)
      assert.equal(await deliveryRepo.findDelivery(tenant.id, '00000000-0000-0000-0000-00000000dead', created.id), null)

      throw new Rollback('rollback')
    })
  } catch (error) {
    if (!(error instanceof Rollback)) throw error
  } finally {
    await db.$disconnect()
  }
})

test('intégration DB (rollback): dépense annulée sans suppression, caisse espèces et isolation', async (t) => {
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
      const estRepo = createPrismaEstablishmentRepository(tdb)
      const expenseRepo = createPrismaExpenseRepository(tdb)
      const cashRepo = createPrismaCashRepository(tdb)

      const tenant = await tenantRepo.create(buildTenantDraft(
        { name: 'Tenant Dépense', slug: `dep-${Date.now()}` },
        { tenantId: '00000000-0000-0000-0000-000000000000', userId: '00000000-0000-0000-0000-000000000001' }
      ))
      const est = await estRepo.create({
        tenantId: tenant.id,
        name: 'Salle',
        address: null,
        phone: null,
        taxRateBps: 0,
        openingHours: null,
        isActive: true,
        createdByUserId: '00000000-0000-0000-0000-000000000001',
        createdAt: new Date()
      })
      const user = await tdb.user.create({ data: { name: 'Dépense User', email: `dep-${Date.now()}@example.test`, passwordHash: 'x'.repeat(60) } })
      const context = { tenantId: tenant.id, establishmentId: est.id, userId: user.id }
      const spentAt = new Date(Date.now() - 60_000).toISOString()

      const cashDraft = buildExpenseDraft({
        category: 'INGREDIENTS',
        amountCents: 1000,
        spentAt,
        paidFrom: 'CASH',
        note: 'Achat de légumes'
      }, context)
      const mobileDraft = buildExpenseDraft({
        category: 'TRANSPORT',
        amountCents: 700,
        spentAt,
        paidFrom: 'MOBILE_MONEY',
        note: 'Course en taxi'
      }, context)
      const cancelledDraft = buildExpenseDraft({
        category: 'EQUIPMENT',
        amountCents: 500,
        spentAt,
        paidFrom: 'CASH',
        note: 'Matériel retourné'
      }, context)
      const cashExpense = await expenseRepo.create(cashDraft)
      await expenseRepo.create(mobileDraft)
      const toCancel = await expenseRepo.create(cancelledDraft)

      const found = await expenseRepo.findExpense(tenant.id, est.id, cashExpense.id)
      assert.equal(found?.state, 'RECORDED')
      assert.equal(found?.paidFrom, 'CASH')
      assert.equal(found?.amountCents, 1000)

      const state = await expenseRepo.findExpense(tenant.id, est.id, toCancel.id)
      assert.ok(state)
      const cancellation = cancelExpenseRule(state!, { reason: 'Retour fournisseur' }, user.id)
      await expenseRepo.cancel(tenant.id, est.id, toCancel.id, cancellation)
      const cancelled = await tdb.expense.findUnique({ where: { id: toCancel.id } })
      assert.equal(cancelled?.state, 'CANCELLED')
      assert.equal(cancelled?.cancellationReason, 'Retour fournisseur')
      assert.equal(cancelled?.cancelledById, user.id)
      assert.ok(cancelled?.cancelledAt)
      await assert.rejects(
        expenseRepo.cancel(tenant.id, est.id, toCancel.id, cancellation),
        (e: unknown) => (e as { message?: string }).message?.includes('déjà annulée') === true
      )

      const session = await cashRepo.openSession({
        tenantId: tenant.id,
        establishmentId: est.id,
        openedByUserId: user.id,
        openingAmountCents: 10000,
        status: 'OPEN',
        openedAt: new Date(Date.now() - 120_000)
      })
      const record = await cashRepo.findSessionById(tenant.id, est.id, session.id)
      assert.ok(record)
      const flow = await cashRepo.getCashFlow(tenant.id, est.id, record!)
      assert.equal(flow.cashExpensesCents, 1000) // dépense mobile money et annulée exclues

      // Lecture des sessions du tenant, utilisée par GET /cash/sessions.
      const sessions = await cashRepo.listSessionsByEstablishment(tenant.id, est.id)
      assert.equal(sessions.some((entry) => entry.id === session.id), true)

      // isolation tenant / établissement
      assert.equal(await expenseRepo.findExpense('00000000-0000-0000-0000-00000000dead', est.id, cashExpense.id), null)
      assert.equal(await expenseRepo.findExpense(tenant.id, '00000000-0000-0000-0000-00000000dead', cashExpense.id), null)

      throw new Rollback('rollback')
    })
  } catch (error) {
    if (!(error instanceof Rollback)) throw error
  } finally {
    await db.$disconnect()
  }
})

test('intégration DB (rollback): réservation idempotente, affectation, historique et isolation tenant', async (t) => {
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
      const estRepo = createPrismaEstablishmentRepository(tdb)
      const reservationRepo = createPrismaReservationRepository(tdb)

      const tenant = await tenantRepo.create(buildTenantDraft(
        { name: 'Tenant Réservation', slug: `resa-${Date.now()}` },
        { tenantId: '00000000-0000-0000-0000-000000000000', userId: '00000000-0000-0000-0000-000000000001' }
      ))
      const est = await estRepo.create({
        tenantId: tenant.id,
        name: 'Salle',
        address: null,
        phone: null,
        taxRateBps: 0,
        openingHours: null,
        isActive: true,
        createdByUserId: '00000000-0000-0000-0000-000000000001',
        createdAt: new Date()
      })
      const user = await tdb.user.create({ data: { name: 'Réservation User', email: `resa-${Date.now()}@example.test`, passwordHash: 'x'.repeat(60) } })
      const context = { tenantId: tenant.id, establishmentId: est.id, userId: user.id }
      const reservedAt = new Date(Date.now() + 2 * 60 * 60_000).toISOString()

      const zone = await reservationRepo.createZone(buildZoneDraft({ name: 'Terrasse' }, context, []))
      const zoneRow = await tdb.zone.findUnique({ where: { id: zone.id } })
      assert.equal(zoneRow?.createdById, user.id)
      assert.ok(zoneRow?.createdAt)

      const table = await reservationRepo.createTable(buildTableDraft(
        { number: 'T1', capacity: 4, zoneId: zone.id },
        context,
        [],
        [{ id: zone.id, name: 'Terrasse' }]
      ))
      const tableRow = await tdb.diningTable.findUnique({ where: { id: table.id } })
      assert.equal(tableRow?.createdById, user.id)
      assert.equal(tableRow?.status, 'FREE')

      const draft = buildReservationDraft({
        clientName: 'Awa Test',
        phone: '+229 01 23 45 67 89',
        reservedAt,
        covers: 2,
        zoneId: zone.id,
        idempotencyKey: 'resa-key-1'
      }, context)
      const created = await reservationRepo.create(draft)
      const again = await reservationRepo.create(draft)
      assert.equal(again.id, created.id) // idempotence

      const row = await tdb.reservation.findUnique({ where: { id: created.id } })
      assert.equal(row?.status, 'PENDING')
      assert.equal(row?.createdById, user.id)
      assert.equal(row?.idempotencyKey, 'resa-key-1')
      assert.equal(row?.phone, '2290123456789')
      assert.equal(row?.zoneId, zone.id)

      // Réservation publique : aucun utilisateur auteur, la ligne reste traçable.
      const publicCreated = await reservationRepo.create(buildReservationDraft({
        clientName: 'Client Public',
        phone: '+229 01 11 22 33 44',
        reservedAt: new Date(Date.now() + 6 * 60 * 60_000).toISOString(),
        covers: 2,
        idempotencyKey: 'resa-public-1'
      }, { tenantId: tenant.id, establishmentId: est.id, userId: null }))
      const publicRow = await tdb.reservation.findUnique({ where: { id: publicCreated.id } })
      assert.equal(publicRow?.createdById, null)
      assert.equal(publicRow?.status, 'PENDING')

      const found = await reservationRepo.findReservation(tenant.id, est.id, created.id)
      assert.ok(found)
      const tables = await reservationRepo.listTables(tenant.id, est.id)
      const active = await reservationRepo.listActiveReservations(tenant.id, est.id, found!)
      const assignment = assignReservationTable(found!, table.id, tables, active, user.id)
      await reservationRepo.assignTable(tenant.id, est.id, created.id, assignment)
      assert.equal((await reservationRepo.findReservation(tenant.id, est.id, created.id))?.tableId, table.id)

      const assigned = await reservationRepo.findReservation(tenant.id, est.id, created.id)
      const confirmed = transitionReservationRule(assigned!, { toState: 'CONFIRMED' }, tables, active, user.id)
      await reservationRepo.transition(tenant.id, est.id, created.id, confirmed)
      assert.equal((await reservationRepo.findReservation(tenant.id, est.id, created.id))?.state, 'CONFIRMED')

      const confirmedRecord = await reservationRepo.findReservation(tenant.id, est.id, created.id)
      const activeAfterConfirm = await reservationRepo.listActiveReservations(tenant.id, est.id, confirmedRecord!)
      const seated = transitionReservationRule(confirmedRecord!, { toState: 'SEATED' }, tables, activeAfterConfirm, user.id)
      await reservationRepo.transition(tenant.id, est.id, created.id, seated)
      assert.equal((await reservationRepo.findReservation(tenant.id, est.id, created.id))?.state, 'SEATED')

      const events = await tdb.reservationEvent.count({ where: { tenantId: tenant.id, reservationId: created.id } })
      assert.equal(events, 3) // TABLE_ASSIGNED, CONFIRMED, SEATED

      // Annulation motivée : la ligne reste en base, aucun DELETE.
      const other = await reservationRepo.create(buildReservationDraft({
        clientName: 'Koffi Test',
        phone: '+229 01 98 76 54 32',
        reservedAt: new Date(Date.now() + 5 * 60 * 60_000).toISOString(),
        covers: 4,
        idempotencyKey: 'resa-key-2'
      }, context))
      const otherRecord = await reservationRepo.findReservation(tenant.id, est.id, other.id)
      const otherActive = await reservationRepo.listActiveReservations(tenant.id, est.id, otherRecord!)
      const otherConfirmed = transitionReservationRule(otherRecord!, { toState: 'CONFIRMED' }, tables, otherActive, user.id)
      await reservationRepo.transition(tenant.id, est.id, other.id, otherConfirmed)
      const otherConfirmedRecord = await reservationRepo.findReservation(tenant.id, est.id, other.id)
      const cancelled = transitionReservationRule(
        otherConfirmedRecord!,
        { toState: 'CANCELLED', reason: 'Client empêché' },
        tables,
        otherActive,
        user.id
      )
      await reservationRepo.transition(tenant.id, est.id, other.id, cancelled)
      const otherRow = await tdb.reservation.findUnique({ where: { id: other.id } })
      assert.ok(otherRow) // pas de suppression physique
      assert.equal(otherRow?.status, 'CANCELLED')
      assert.equal(otherRow?.reason, 'Client empêché')
      const otherEvents = await tdb.reservationEvent.count({ where: { tenantId: tenant.id, reservationId: other.id } })
      assert.equal(otherEvents, 2) // CONFIRMED, CANCELLED

      // isolation tenant / établissement
      assert.equal(await reservationRepo.findReservation('00000000-0000-0000-0000-00000000dead', est.id, created.id), null)
      assert.equal(await reservationRepo.findReservation(tenant.id, '00000000-0000-0000-0000-00000000dead', created.id), null)

      throw new Rollback('rollback')
    })
  } catch (error) {
    if (!(error instanceof Rollback)) throw error
  } finally {
    await db.$disconnect()
  }
})

test('intégration DB (rollback): client créé, modifié, anonymisé sans suppression et isolation tenant', async (t) => {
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
      const estRepo = createPrismaEstablishmentRepository(tdb)
      const customerRepo = createPrismaCustomerRepository(tdb)

      const tenant = await tenantRepo.create(buildTenantDraft(
        { name: 'Tenant Client', slug: `cli-${Date.now()}` },
        { tenantId: '00000000-0000-0000-0000-000000000000', userId: '00000000-0000-0000-0000-000000000001' }
      ))
      const est = await estRepo.create({
        tenantId: tenant.id,
        name: 'Salle',
        address: null,
        phone: null,
        taxRateBps: 0,
        openingHours: null,
        isActive: true,
        createdByUserId: '00000000-0000-0000-0000-000000000001',
        createdAt: new Date()
      })
      const user = await tdb.user.create({ data: { name: 'Client User', email: `cli-${Date.now()}@example.test`, passwordHash: 'x'.repeat(60) } })
      const context = { tenantId: tenant.id, establishmentId: est.id, userId: user.id }

      const created = await customerRepo.create(buildCustomerDraft({
        name: 'Awa Houngbo',
        phone: '+229 01 02 03 04',
        email: 'Awa@Example.COM',
        preferences: 'Sans piment'
      }, context))

      const found = await customerRepo.findCustomer(tenant.id, created.id)
      assert.equal(found?.name, 'Awa Houngbo')
      assert.equal(found?.phone, '22901020304')
      assert.equal(found?.email, 'awa@example.com')
      assert.equal(found?.anonymizedAt, null)
      assert.equal(found?.hasOrders, false)

      const row = await tdb.customer.findUnique({ where: { id: created.id } })
      assert.equal(row?.createdById, user.id)
      assert.equal(row?.establishmentId, est.id)

      const update = applyCustomerUpdate(found!, { preferences: 'Sans oignon' })
      await customerRepo.update(tenant.id, created.id, update)
      const updated = await customerRepo.findCustomer(tenant.id, created.id)
      assert.equal(updated?.preferences, 'Sans oignon')
      assert.equal(updated?.phone, '22901020304') // les autres champs sont conservés

      // Recherche : la règle s'applique aux lignes du tenant uniquement.
      const second = await customerRepo.create(buildCustomerDraft({
        name: 'Koffi Adjo',
        phone: '+229 01 98 76 54 32'
      }, context))
      const customers = await customerRepo.listCustomers(tenant.id)
      assert.deepEqual(
        customers.filter((customer) => matchesCustomerQuery(customer, 'awa')).map((customer) => customer.id),
        [created.id]
      )
      assert.equal(customers.filter((customer) => matchesCustomerQuery(customer, '0198')).length, 1)
      assert.ok(second.id)

      const phones = await customerRepo.listPhones(tenant.id)
      assert.equal(phones.includes('22901020304'), true)
      assert.equal((await customerRepo.listPhones(tenant.id, created.id)).includes('22901020304'), false)

      // Anonymisation : champs personnels effacés, ligne et identifiant conservés.
      const beforeAnonymization = await customerRepo.findCustomer(tenant.id, created.id)
      const orderCount = await customerRepo.countOrders(tenant.id, created.id)
      const anonymization = anonymizeCustomerRule(beforeAnonymization!, { reason: 'Demande du client' }, user.id, new Date(), orderCount)
      await customerRepo.anonymize(tenant.id, created.id, anonymization)
      const anonymized = await customerRepo.findCustomer(tenant.id, created.id)
      assert.ok(anonymized)
      assert.equal(anonymized?.name, null)
      assert.equal(anonymized?.phone, null)
      assert.equal(anonymized?.email, null)
      assert.equal(anonymized?.preferences, null)
      assert.ok(anonymized?.anonymizedAt)
      const anonymizedRow = await tdb.customer.findUnique({ where: { id: created.id } })
      assert.equal(anonymizedRow?.anonymizedById, user.id)
      assert.equal(anonymizedRow?.anonymizationReason, 'Demande du client')

      await assert.rejects(
        customerRepo.update(tenant.id, created.id, { name: null, phone: null, email: null, preferences: null, updatedAt: new Date() }),
        (e: unknown) => (e as { message?: string }).message?.includes('anonymisé') === true
      )
      await assert.rejects(
        customerRepo.anonymize(tenant.id, created.id, anonymization),
        (e: unknown) => (e as { message?: string }).message?.includes('déjà anonymisé') === true
      )
      // Le second client n'est pas touché.
      assert.equal((await customerRepo.findCustomer(tenant.id, second.id))?.name, 'Koffi Adjo')

      // isolation tenant
      assert.equal(await customerRepo.findCustomer('00000000-0000-0000-0000-00000000dead', second.id), null)

      throw new Rollback('rollback')
    })
  } catch (error) {
    if (!(error instanceof Rollback)) throw error
  } finally {
    await db.$disconnect()
  }
})

test('intégration DB (rollback): journal de service borné au tenant/établissement et au jour', async (t) => {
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
      const estRepo = createPrismaEstablishmentRepository(tdb)
      const orderRepo = createPrismaOrderRepository(tdb)
      const reader = createPrismaServiceJournalReader(tdb)

      const tenant = await tenantRepo.create(buildTenantDraft(
        { name: 'Tenant Journal', slug: `jrn-${Date.now()}` },
        { tenantId: '00000000-0000-0000-0000-000000000000', userId: '00000000-0000-0000-0000-000000000001' }
      ))
      const est = await estRepo.create({
        tenantId: tenant.id,
        name: 'Salle',
        address: null,
        phone: null,
        taxRateBps: 0,
        openingHours: null,
        isActive: true,
        createdByUserId: '00000000-0000-0000-0000-000000000001',
        createdAt: new Date()
      })
      const annexe = await estRepo.create({
        tenantId: tenant.id,
        name: 'Annexe',
        address: null,
        phone: null,
        taxRateBps: 0,
        openingHours: null,
        isActive: true,
        createdByUserId: '00000000-0000-0000-0000-000000000001',
        createdAt: new Date()
      })
      const user = await tdb.user.create({ data: { name: 'Journal User', email: `jrn-${Date.now()}@example.test`, passwordHash: 'x'.repeat(60) } })
      const now = new Date()
      const timeZone = 'Africa/Porto-Novo'
      const day = serviceDay(now, timeZone)

      const orderDraft = (establishmentId: string, key: string) => ({
        tenantId: tenant.id,
        establishmentId,
        createdByUserId: user.id,
        channel: 'DELIVERY' as const,
        requestedFor: null,
        notes: null,
        currency: 'XOF' as const,
        idempotencyKey: key,
        lines: [{ productId: null, productNameSnapshot: 'Riz', variantNameSnapshot: null, unitPriceCents: 2500, quantity: 1, instruction: null, options: [], lineTotalCents: 2500 }],
        subtotalCents: 2500,
        discountCents: 0,
        taxCents: 0,
        tipCents: 0,
        totalCents: 2500,
        states: { orderState: 'CONFIRMED' as const, preparationState: 'TO_PREPARE' as const, fulfilmentState: 'TO_HAND_OVER' as const, paymentState: 'UNPAID' as const }
      })
      const order = await orderRepo.create(orderDraft(est.id, `jrn-order-${Date.now()}`))
      // Une commande dans un autre établissement du même tenant ne doit pas compter.
      await orderRepo.create(orderDraft(annexe.id, `jrn-order-annexe-${Date.now()}`))

      const payment = await tdb.payment.create({
        data: {
          tenantId: tenant.id,
          orderId: order.id,
          method: 'CASH',
          amountCents: 2500,
          status: 'CONFIRMED',
          createdById: user.id,
          confirmedAt: now,
          createdAt: now
        }
      })
      await tdb.refund.create({
        data: {
          tenantId: tenant.id,
          paymentId: payment.id,
          orderId: order.id,
          amountCents: 500,
          reason: 'Retour client',
          status: 'CONFIRMED',
          createdById: user.id,
          createdAt: now
        }
      })
      await tdb.cashSession.create({
        data: {
          tenantId: tenant.id,
          establishmentId: est.id,
          openedById: user.id,
          openingAmountCents: 10000,
          openedAt: new Date(now.getTime() - 3_600_000),
          closedAt: now,
          expectedAmountCents: 12500,
          countedAmountCents: 12400,
          varianceCents: -100,
          varianceReason: 'Erreur de rendu'
        }
      })

      const input = await reader.read({
        tenantId: tenant.id,
        establishmentId: est.id,
        timeZone,
        day
      })
      const journal = buildServiceJournal(input, day)
      assert.equal(journal.orders.confirmed, 1) // l'annexe est exclue
      assert.equal(journal.orders.confirmedValueCents, 2500)
      assert.equal(journal.payments.confirmedCents, 2500)
      assert.equal(journal.payments.refundedCents, 500)
      assert.equal(journal.payments.netConfirmedCents, 2000)
      assert.equal(journal.cash.closed, 1)
      assert.equal(journal.cash.varianceCents, -100)
      assert.equal(journal.completeness.orders, true)
      assert.equal(journal.completeness.payments, true)
      assert.equal(journal.completeness.cash, true)
      // Absence assumée : pas d'instantané de production ni de comptage valorisé.
      assert.equal(journal.completeness.production, false)
      assert.equal(journal.completeness.stock, false)

      const emptyDay = '2000-01-01'
      const empty = buildServiceJournal(
        await reader.read({ tenantId: tenant.id, establishmentId: est.id, timeZone, day: emptyDay }),
        emptyDay
      )
      assert.equal(empty.alerts[0]?.code, 'EMPTY_DAY')
      assert.equal(empty.entries.length, 0)

      // isolation tenant : un autre tenant ne voit pas cet établissement
      await assert.rejects(
        reader.read({ tenantId: '00000000-0000-0000-0000-00000000dead', establishmentId: est.id, timeZone, day }),
        (e: unknown) => (e as { code?: string }).code === 'TENANT_MISMATCH'
      )
      // jour impossible : refus explicite, jamais une requête sur une date invalide
      await assert.rejects(
        reader.read({ tenantId: tenant.id, establishmentId: est.id, timeZone, day: '2026-02-31' }),
        (e: unknown) => (e as { code?: string }).code === 'VALIDATION_ERROR'
      )

      throw new Rollback('rollback')
    })
  } catch (error) {
    if (!(error instanceof Rollback)) throw error
  } finally {
    await db.$disconnect()
  }
})

test('intégration DB (rollback): invitation activée une seule fois et jamais pour un compte existant', async (t) => {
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
      const estRepo = createPrismaEstablishmentRepository(tdb)
      const userRepo = createPrismaUserRepository(tdb)
      const authRepo = createPrismaAuthRepository(tdb)

      const tenant = await tenantRepo.create(buildTenantDraft(
        { name: 'Tenant Invitation', slug: `inv-${Date.now()}` },
        { tenantId: '00000000-0000-0000-0000-000000000000', userId: '00000000-0000-0000-0000-000000000001' }
      ))
      const est = await estRepo.create({
        tenantId: tenant.id,
        name: 'Salle',
        address: null,
        phone: null,
        taxRateBps: 0,
        openingHours: null,
        isActive: true,
        createdByUserId: '00000000-0000-0000-0000-000000000001',
        createdAt: new Date()
      })
      const inviter = await tdb.user.create({ data: { name: 'Patron', email: `patron-${Date.now()}@example.test`, passwordHash: 'x'.repeat(60) } })
      const now = new Date()
      const expiresAt = new Date(now.getTime() + 3_600_000)
      const email = `invite-${Date.now()}@example.test`

      const invitation = await userRepo.invite({
        tenantId: tenant.id,
        establishmentId: est.id,
        name: 'Invité',
        email,
        phone: null,
        role: 'WAITER',
        status: 'ACTIVE',
        mustChangePassword: true,
        invitedByUserId: inviter.id,
        invitedAt: now,
        activationTokenHash: 'activation-hash-1',
        activationExpiresAt: expiresAt
      })
      assert.equal(invitation.activationRequired, true)

      assert.equal((await authRepo.findInvitation('activation-hash-1', now))?.userId, invitation.userId)
      assert.equal(
        await authRepo.findInvitation('activation-hash-1', new Date(expiresAt.getTime() + 1)),
        null
      )
      assert.equal(await authRepo.findInvitation('autre-hash', now), null)

      const activated = await authRepo.activateInvitation(
        invitation.userId,
        'activation-hash-1',
        'bcrypt-hash-activation',
        now
      )
      assert.equal(activated?.id, invitation.userId)
      assert.equal(activated?.memberships.length, 1)
      assert.equal(activated?.memberships[0]?.tenantId, tenant.id)

      // Usage unique : le jeton ne peut pas resservir.
      assert.equal(await authRepo.findInvitation('activation-hash-1', now), null)
      assert.equal(
        await authRepo.activateInvitation(invitation.userId, 'activation-hash-1', 'autre', now),
        null
      )

      // Un compte déjà existant n'est pas réactivé par une nouvelle invitation.
      const second = await userRepo.invite({
        tenantId: tenant.id,
        establishmentId: est.id,
        name: 'Invité',
        email,
        phone: null,
        role: 'CASHIER',
        status: 'ACTIVE',
        mustChangePassword: true,
        invitedByUserId: inviter.id,
        invitedAt: now,
        activationTokenHash: 'activation-hash-2',
        activationExpiresAt: expiresAt
      })
      assert.equal(second.activationRequired, false)
      assert.equal(second.userId, invitation.userId)

      throw new Rollback('rollback')
    })
  } catch (error) {
    if (!(error instanceof Rollback)) throw error
  } finally {
    await db.$disconnect()
  }
})

test('intégration DB (rollback): média enregistré avec sa clé préfixée tenant', async (t) => {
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
      const estRepo = createPrismaEstablishmentRepository(tdb)
      const mediaRepo = createPrismaMediaRepository(tdb)

      const tenant = await tenantRepo.create(buildTenantDraft(
        { name: 'Tenant Média', slug: `med-${Date.now()}` },
        { tenantId: '00000000-0000-0000-0000-000000000000', userId: '00000000-0000-0000-0001-000000000001' }
      ))
      await estRepo.create({
        tenantId: tenant.id,
        name: 'Salle',
        address: null,
        phone: null,
        taxRateBps: 0,
        openingHours: null,
        isActive: true,
        createdByUserId: '00000000-0000-0000-0000-000000000001',
        createdAt: new Date()
      })
      const user = await tdb.user.create({ data: { name: 'Média User', email: `med-${Date.now()}@example.test`, passwordHash: 'x'.repeat(60) } })

      const draft = buildMediaDraft(
        { content: Buffer.from('image-webp-smoke'), mimeType: 'image/webp', purpose: 'hero' },
        { tenantId: tenant.id, userId: user.id },
        '99999999-9999-4999-8999-999999999999',
        5 * 1024 * 1024
      )
      const asset = await mediaRepo.create(draft)
      const row = await tdb.mediaAsset.findUnique({ where: { id: asset.id } })
      assert.equal(row?.tenantId, tenant.id)
      assert.equal(row?.storageKey, `tenants/${tenant.id}/site/99999999-9999-4999-8999-999999999999.webp`)
      assert.equal(row?.mimeType, 'image/webp')
      assert.equal(row?.sizeBytes, draft.sizeBytes)
      assert.equal(row?.checksum, draft.checksum)
      assert.equal(row?.purpose, 'hero')
      assert.equal(row?.createdByUserId, user.id)
      assert.equal(row?.deletedAt, null)

      // isolation tenant : la même clé n'est jamais lue depuis un autre tenant
      assert.equal(
        await tdb.mediaAsset.findFirst({
          where: { id: asset.id, tenantId: '00000000-0000-0000-0000-00000000dead' }
        }),
        null
      )

      throw new Rollback('rollback')
    })
  } catch (error) {
    if (!(error instanceof Rollback)) throw error
  } finally {
    await db.$disconnect()
  }
})

test('intégration DB (rollback): site brouillon → publication → lecture publique', async (t) => {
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
      const estRepo = createPrismaEstablishmentRepository(tdb)
      const siteRepo = createPrismaSiteRepository(tdb)

      const slug = `site-${Date.now()}`
      const tenant = await tenantRepo.create(buildTenantDraft(
        { name: 'Tenant Site', slug },
        { tenantId: '00000000-0000-0000-0000-000000000000', userId: '00000000-0000-0000-0000-000000000001' }
      ))
      const est = await estRepo.create({
        tenantId: tenant.id,
        name: 'Salle',
        address: null,
        phone: null,
        taxRateBps: 0,
        openingHours: null,
        isActive: true,
        createdByUserId: '00000000-0000-0000-0000-000000000001',
        createdAt: new Date()
      })
      const user = await tdb.user.create({ data: { name: 'Site User', email: `site-${Date.now()}@example.test`, passwordHash: 'x'.repeat(60) } })
      const context = { tenantId: tenant.id, establishmentId: est.id, userId: user.id }

      const first = await siteRepo.saveDraft(buildSiteDraft({
        document: { hero: { title: 'Bienvenue' } },
        templateId: 'luxury-dining',
        themeId: 'pure-white-gold',
        note: 'Brouillon initial'
      }, context))
      const draftState = await siteRepo.findConfig(tenant.id, est.id)
      assert.equal(draftState.draft?.id, first.versionId)
      assert.equal(draftState.draft?.status, 'DRAFT')
      assert.equal(draftState.published, null)

      // Une seconde sauvegarde met à jour le même brouillon, sans empiler les versions.
      const second = await siteRepo.saveDraft(buildSiteDraft({
        document: { hero: { title: 'Bienvenue au Palmier' } },
        templateId: 'luxury-dining',
        themeId: 'obsidian-champagne'
      }, context))
      assert.equal(second.versionId, first.versionId)
      const edited = await siteRepo.findConfig(tenant.id, est.id)
      assert.equal(edited.draft?.themeId, 'obsidian-champagne')
      assert.deepEqual(edited.draft?.document, { hero: { title: 'Bienvenue au Palmier' } })

      const published = await siteRepo.publish(tenant.id, est.id, user.id, new Date())
      assert.equal(published.versionId, first.versionId)
      const afterPublish = await siteRepo.findConfig(tenant.id, est.id)
      assert.equal(afterPublish.draft, null)
      assert.equal(afterPublish.published?.id, first.versionId)
      assert.equal(afterPublish.published?.status, 'PUBLISHED')

      const publicSite = await siteRepo.findPublicConfig(slug)
      assert.equal(publicSite?.tenantName, 'Tenant Site')
      assert.equal(publicSite?.tenantId, tenant.id)
      assert.equal(publicSite?.establishmentId, est.id)
      assert.deepEqual(publicSite?.document, { hero: { title: 'Bienvenue au Palmier' } })
      assert.equal(await siteRepo.findPublicConfig(`inconnu-${Date.now()}`), null)

      // Menu digital public : seuls les plats disponibles des catégories ouvertes.
      const category = await tdb.category.create({
        data: { tenantId: tenant.id, establishmentId: est.id, name: 'Plats', sortOrder: 1, isOpen: true },
        select: { id: true }
      })
      await tdb.category.create({
        data: { tenantId: tenant.id, establishmentId: est.id, name: 'Fermée', sortOrder: 2, isOpen: false }
      })
      await tdb.product.create({
        data: { tenantId: tenant.id, establishmentId: est.id, categoryId: category.id, name: 'Poulet braisé', priceCents: 2500, isAvailable: true }
      })
      await tdb.product.create({
        data: { tenantId: tenant.id, establishmentId: est.id, categoryId: category.id, name: 'Plat épuisé', priceCents: 3000, isAvailable: false }
      })
      assert.deepEqual(await siteRepo.resolvePublicEstablishment(slug), {
        tenantId: tenant.id,
        establishmentId: est.id
      })
      assert.equal(await siteRepo.resolvePublicEstablishment(`inconnu-${Date.now()}`), null)

      const publicMenu = await siteRepo.findPublicMenu(slug)
      assert.equal(publicMenu?.tenantName, 'Tenant Site')
      assert.equal(publicMenu?.currency, 'XOF')
      assert.equal(publicMenu?.categories.length, 1)
      assert.deepEqual(
        publicMenu?.categories[0]?.items.filter((item) => item.available).map((item) => item.name),
        ['Poulet braisé']
      )
      assert.deepEqual(
        publicMenu?.categories[0]?.items.filter((item) => !item.available).map((item) => item.name),
        ['Plat épuisé']
      )
      assert.equal(await siteRepo.findPublicMenu(`inconnu-${Date.now()}`), null)

      // Sans brouillon, publier est refusé.
      await assert.rejects(
        siteRepo.publish(tenant.id, est.id, user.id, new Date()),
        (e: unknown) => (e as { code?: string }).code === 'STATE_TRANSITION_FORBIDDEN'
      )

      // Un nouveau brouillon ne remplace pas la version publiée.
      const next = await siteRepo.saveDraft(buildSiteDraft({
        document: { hero: { title: 'Deuxième service' } },
        templateId: 'luxury-dining',
        themeId: 'pure-white-gold'
      }, context))
      assert.notEqual(next.versionId, first.versionId)
      assert.equal((await siteRepo.findPublicConfig(slug))?.document && JSON.stringify((await siteRepo.findPublicConfig(slug))?.document).includes('Deuxième service'), false)

      // isolation tenant
      const isolated = await siteRepo.findConfig('00000000-0000-0000-0000-00000000dead', est.id)
      assert.equal(isolated.draft, null)
      assert.equal(isolated.published, null)

      throw new Rollback('rollback')
    })
  } catch (error) {
    if (!(error instanceof Rollback)) throw error
  } finally {
    await db.$disconnect()
  }
})

test('intégration DB (rollback): commande publique sans compte, contact et suivi par jeton', async (t) => {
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
      const estRepo = createPrismaEstablishmentRepository(tdb)
      const orderRepo = createPrismaOrderRepository(tdb)

      const tenant = await tenantRepo.create(buildTenantDraft(
        { name: 'Tenant Public', slug: `pub-${Date.now()}` },
        { tenantId: '00000000-0000-0000-0000-000000000000', userId: '00000000-0000-0000-0000-000000000001' }
      ))
      const est = await estRepo.create({
        tenantId: tenant.id,
        name: 'Salle',
        address: null,
        phone: null,
        taxRateBps: 0,
        openingHours: null,
        isActive: true,
        createdByUserId: '00000000-0000-0000-0000-000000000001',
        createdAt: new Date()
      })
      const category = await tdb.category.create({
        data: { tenantId: tenant.id, establishmentId: est.id, name: 'Plats', sortOrder: 1, isOpen: true },
        select: { id: true }
      })
      const product = await tdb.product.create({
        data: { tenantId: tenant.id, establishmentId: est.id, categoryId: category.id, name: 'Poulet public', priceCents: 3000, isAvailable: true },
        select: { id: true }
      })
      const group = await tdb.modifierGroup.create({
        data: { tenantId: tenant.id, productId: product.id, name: 'Sauce', isRequired: true, minSelections: 1, maxSelections: 1 },
        select: { id: true }
      })
      const option = await tdb.modifierOption.create({
        data: { tenantId: tenant.id, groupId: group.id, name: 'Piment', priceDeltaCents: 200, isAvailable: true },
        select: { id: true }
      })

      const products = await orderRepo.loadPublicProducts(tenant.id, est.id, [product.id])
      assert.equal(products.length, 1)
      assert.equal(products[0]?.groups[0]?.options[0]?.name, 'Piment')

      const lines = buildPublicOrderLines(
        [{ productId: product.id, quantity: 2, optionIds: [option.id] }],
        products
      )
      const draft = buildOrderDraft(
        { channel: 'TAKEAWAY', lines, idempotencyKey: 'public-order-1' },
        { tenantId: tenant.id, establishmentId: est.id, userId: null },
        'XOF'
      )
      const trackingToken = deriveTrackingToken('secret-db-test-32-caracteres-minimum', tenant.id, 'public-order-1')
      const trackingTokenHash = hashOpaqueToken(trackingToken)
      const created = await orderRepo.create({
        ...draft,
        customerName: 'Client Public',
        customerPhone: '2290199999999',
        trackingTokenHash,
        trackingExpiresAt: new Date(Date.now() + 3_600_000),
        source: 'PUBLIC_SITE'
      })

      const row = await tdb.order.findUnique({
        where: { id: created.id },
        include: { customer: true }
      })
      assert.equal(row?.source, 'PUBLIC_SITE')
      assert.equal(row?.createdByUserId, null)
      assert.equal(row?.trackingTokenHash, trackingTokenHash)
      assert.equal(row?.customer?.phone, '2290199999999')
      assert.equal(row?.totalCents, 2 * (3000 + 200))

      const tracking = await orderRepo.findByTrackingToken(
        tenant.id,
        est.id,
        trackingTokenHash,
        new Date()
      )
      assert.equal(tracking?.number, row?.number)
      assert.equal(tracking?.totalCents, row?.totalCents)
      assert.equal(tracking?.lines[0]?.quantity, 2)
      assert.equal(
        await orderRepo.findByTrackingToken(tenant.id, est.id, hashOpaqueToken('mauvais-jeton'), new Date()),
        null
      )
      assert.equal(
        await orderRepo.findByTrackingToken(
          tenant.id,
          est.id,
          trackingTokenHash,
          new Date(Date.now() + 2 * 3_600_000)
        ),
        null
      )

      throw new Rollback('rollback')
    })
  } catch (error) {
    if (!(error instanceof Rollback)) throw error
  } finally {
    await db.$disconnect()
  }
})
