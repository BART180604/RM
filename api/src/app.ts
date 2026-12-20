import { createHash, randomUUID } from 'node:crypto'
import fastifyCors from '@fastify/cors'
import fastifyJwt from '@fastify/jwt'
import bcrypt from 'bcrypt'
import Fastify from 'fastify'
import { env } from './config/env'
import { getPrismaClient } from './infrastructure/database/prisma-client'
import { prisma } from './infrastructure/database/prisma'
import { createPrismaTenantRepository } from './infrastructure/tenants/prisma-tenant-repository'
import { createPrismaUserRepository } from './infrastructure/users/prisma-user-repository'
import { createPrismaEstablishmentRepository } from './infrastructure/establishments/prisma-establishment-repository'
import { createPrismaCatalogRepository } from './infrastructure/catalog/prisma-catalog-repository'
import { createPrismaOrderRepository } from './infrastructure/orders/prisma-order-repository'
import { orderRoutes } from './modules/orders/orders.routes'
import {
  applyTransition as applyOrderTransition,
  buildOrderDraft,
  buildPublicOrderLines
} from './modules/orders/orders.service'

import { createPrismaPaymentRepository } from './infrastructure/payments/prisma-payment-repository'
import { createPrismaCashRepository } from './infrastructure/cash/prisma-cash-repository'
import { paymentRoutes } from './modules/payments/payments.routes'
import { cashRoutes } from './modules/cash/cash.routes'

import { createPrismaInventoryRepository } from './infrastructure/inventory/prisma-inventory-repository'
import { createPrismaProductionRepository } from './infrastructure/production/prisma-production-repository'
import { createPrismaDeliveryRepository } from './infrastructure/deliveries/prisma-delivery-repository'
import { createPrismaExpenseRepository } from './infrastructure/expenses/prisma-expense-repository'
import { createPrismaReservationRepository } from './infrastructure/reservations/prisma-reservation-repository'
import { createPrismaCustomerRepository } from './infrastructure/customers/prisma-customer-repository'
import { createPrismaServiceJournalReader } from './infrastructure/analytics/prisma-service-journal-reader'
import { createPrismaMediaRepository } from './infrastructure/media/prisma-media-repository'
import { createPrismaSiteRepository } from './infrastructure/site/prisma-site-repository'
import { createObjectStorage } from './infrastructure/storage/create-object-storage'
import { siteRoutes } from './modules/site/site.routes'
import { assertPublishable, buildSiteDraft } from './modules/site/site.service'
import { siteTemplates } from './modules/site/site.catalog'
import { analyticsRoutes } from './modules/analytics/analytics.routes'
import { mediaRoutes } from './modules/media/media.routes'
import { buildMediaDraft } from './modules/media/media.service'
import { buildServiceJournal } from './modules/analytics/analytics.service'
import { customerRoutes } from './modules/customers/customers.routes'
import { inventoryRoutes } from './modules/inventory/inventory.routes'
import { productionRoutes } from './modules/production/production.routes'
import { deliveryRoutes } from './modules/deliveries/deliveries.routes'
import { expenseRoutes } from './modules/expenses/expenses.routes'
import { reservationRoutes } from './modules/reservations/reservations.routes'
import {
  applyStockMovement,
  buildPhysicalCount,
  buildStockMovement
} from './modules/inventory/inventory.service'
import {
  buildProductionBatch,
  buildProductionPlan,
  confirmProductionPlan,
  declareWaste
} from './modules/production/production.service'
import {
  assignCourier as assignCourierRule,
  buildDeliveryDraft,
  transitionDelivery as transitionDeliveryRule
} from './modules/deliveries/deliveries.service'
import {
  buildExpenseDraft,
  cancelExpense as cancelExpenseRule
} from './modules/expenses/expenses.service'
import {
  assignTable as assignReservationTable,
  buildReservationDraft,
  buildTableDraft,
  buildZoneDraft,
  transitionReservation as transitionReservationRule
} from './modules/reservations/reservations.service'
import {
  anonymizeCustomer as anonymizeCustomerRule,
  applyCustomerUpdate,
  assertUniquePhone,
  buildCustomerDraft,
  matchesCustomerQuery
} from './modules/customers/customers.service'
import {
  assertNoOpenSession,
  buildCashSessionDraft,
  closeCashSession as closeCashSessionRule,
  computeExpectedCashCents
} from './modules/cash/cash.service'
import {
  assertPaymentAllocation,
  buildPaymentDraft,
  buildRefundDraft,
  cancelPendingPayment,
  confirmPayment as confirmPaymentRule,
  confirmRefund as confirmRefundRule
} from './modules/payments/payments.service'
import { catalogRoutes } from './modules/catalog/catalog.routes'
import {
  applyAvailabilityChange,
  assertUniqueCategoryName,
  assertUniqueProductName,
  buildCategoryClosure,
  buildCategoryDraft,
  buildProductDraft
} from './modules/catalog/catalog.service'
import { establishmentRoutes } from './modules/establishments/establishments.routes'
import {
  assertUniqueEstablishmentName,
  buildEstablishmentDraft,
  deactivateEstablishment,
  reactivateEstablishment
} from './modules/establishments/establishments.service'
import { userRoutes } from './modules/users/users.routes'
import {
  assertUniqueUserIdentity,
  buildUserInvitation,
  changeMembershipRole,
  reactivateMembership,
  revokeMembership,
  suspendMembership,
  updateUserProfile
} from './modules/users/users.service'
import { tenantRoutes } from './modules/tenants/tenants.routes'
import {
  assertUniqueSlug,
  buildTenantDraft,
  reactivateTenant,
  suspendTenant
} from './modules/tenants/tenants.service'
import {
  createInMemoryAuthRepository,
  previewOwnerSeed
} from './infrastructure/identity/in-memory-auth-repository'
import { createPrismaAuthRepository } from './infrastructure/identity/prisma-auth-repository'
import { createJwtTokenIssuer } from './infrastructure/identity/jwt-token-issuer'
import { identityRoutes } from './modules/identity/identity.routes'
import {
  acceptInvitation as acceptInvitationUser,
  currentUser,
  login as loginUser,
  logout as logoutUser,
  refresh as refreshSession,
  register as registerAccount
} from './modules/identity/identity.service'
import { createMailSender } from './infrastructure/notifications/mail-sender'
import {
  createOpaqueToken,
  deriveTrackingToken,
  hashOpaqueToken
} from './shared/utils/opaque-token'
import { createRateLimiter } from './shared/utils/rate-limiter'
import type { IdentityDependencies } from './modules/identity/identity.types'
import { AppError, fail } from './shared/errors/app-error'

function shouldUsePrismaAuth(): boolean {
  if (process.env.AUTH_DRIVER === 'memory') return false
  if (process.env.AUTH_DRIVER === 'prisma') return true
  return env.NODE_ENV !== 'test'
}

export async function buildApp() {
  const app = Fastify({
    logger: { level: env.NODE_ENV === 'production' ? 'warn' : 'info' },
    trustProxy: true
  })

  const publicReservationLimiter = createRateLimiter(
    env.PUBLIC_RESERVATION_RATE_LIMIT,
    env.PUBLIC_RESERVATION_WINDOW_MINUTES * 60_000
  )
  const publicOrderLimiter = createRateLimiter(
    env.PUBLIC_ORDER_RATE_LIMIT,
    env.PUBLIC_ORDER_WINDOW_MINUTES * 60_000
  )

  await app.register(fastifyJwt, { secret: env.JWT_SECRET })
  await app.register(fastifyCors, { origin: env.WEB_URL, credentials: true })

  // Envoi d'image brut : la limite du corps est la taille média configurée.
  app.addContentTypeParser(
    /^image\//,
    { parseAs: 'buffer', bodyLimit: env.MEDIA_MAX_BYTES },
    (_request, body, done) => done(null, body)
  )

  const authRepository = shouldUsePrismaAuth()
    ? await (async () => {
        const db = getPrismaClient()
        const { ensurePreviewOwner } = await import('./infrastructure/identity/prisma-auth-repository')
        await ensurePreviewOwner(db, env.PREVIEW_OWNER_EMAIL, env.PREVIEW_OWNER_PASSWORD, (password) => bcrypt.hash(password, 10))
        return createPrismaAuthRepository(db)
      })()
    : createInMemoryAuthRepository(await previewOwnerSeed(env.PREVIEW_OWNER_EMAIL, env.PREVIEW_OWNER_PASSWORD))

  const identityDependencies: IdentityDependencies = {
    repository: authRepository,
    tokens: createJwtTokenIssuer(app),
    verifyPassword: (password, hash) => bcrypt.compare(password, hash),
    hashPassword: (password) => bcrypt.hash(password, 10),
    hashToken: async (token) => createHash('sha256').update(token).digest('hex')
  }
  await app.register(identityRoutes, {
    register: (input) => registerAccount(input, identityDependencies),
    me: (userId) => currentUser(userId, identityDependencies),
    login: (credentials) => loginUser(credentials, identityDependencies),
    refresh: (request) => refreshSession(request, identityDependencies),
    logout: (request) => logoutUser(request, identityDependencies),
    acceptInvitation: (input) => acceptInvitationUser(input, identityDependencies)
  })

  if (shouldUsePrismaAuth()) {
    const db = getPrismaClient()
    const mailSender = createMailSender()
    const tenantRepo = createPrismaTenantRepository(db)
    const userRepo = createPrismaUserRepository(db)
    const establishmentRepo = createPrismaEstablishmentRepository(db)
    const catalogRepo = createPrismaCatalogRepository(db)
    const orderRepo = createPrismaOrderRepository(db)
    const paymentRepo = createPrismaPaymentRepository(db)
    const cashRepo = createPrismaCashRepository(db)
    const inventoryRepo = createPrismaInventoryRepository(db)
    const productionRepo = createPrismaProductionRepository(db)
    const deliveryRepo = createPrismaDeliveryRepository(db)
    const expenseRepo = createPrismaExpenseRepository(db)
    const reservationRepo = createPrismaReservationRepository(db)
    const customerRepo = createPrismaCustomerRepository(db)
    const serviceJournalReader = createPrismaServiceJournalReader(db)
    const mediaRepo = createPrismaMediaRepository(db)
    const siteRepo = createPrismaSiteRepository(db)
    const objectStorage = createObjectStorage()

    await app.register(tenantRoutes, {
      createTenant: async (input, context) => {
        const draft = buildTenantDraft(input, context)
        const existingBySlug = await tenantRepo.findBySlug(draft.slug)
        assertUniqueSlug(draft.slug, existingBySlug ? [existingBySlug.slug] : [])
        return tenantRepo.create(draft)
      },
      suspendTenant: async (tenantId, input, context) => {
        const tenant = await tenantRepo.findById(tenantId)
        if (!tenant || tenant.id !== context.tenantId) throw fail.tenantMismatch()
        const suspension = suspendTenant(tenant, input, context.userId)
        await tenantRepo.suspend(tenantId, suspension)
      },
      reactivateTenant: async (tenantId, context) => {
        const tenant = await tenantRepo.findById(tenantId)
        if (!tenant || tenant.id !== context.tenantId) throw fail.tenantMismatch()
        const reactivation = reactivateTenant(tenant, context.userId)
        await tenantRepo.reactivate(tenantId, reactivation)
      }
    })

    await app.register(establishmentRoutes, {
      createEstablishment: async (input, context) => {
        const draft = buildEstablishmentDraft(input, context)
        const names = await establishmentRepo.listNames(context.tenantId)
        assertUniqueEstablishmentName(draft.name, names)
        return establishmentRepo.create(draft)
      },
      deactivateEstablishment: async (establishmentId, input, context) => {
        const establishment = await establishmentRepo.findById(context.tenantId, establishmentId)
        if (!establishment) throw fail.tenantMismatch()
        const activeCount = await establishmentRepo.countActive(context.tenantId)
        const deactivation = deactivateEstablishment(establishment, activeCount, input, context.userId)
        await establishmentRepo.deactivate(context.tenantId, establishmentId, deactivation)
      },
      reactivateEstablishment: async (establishmentId, context) => {
        const establishment = await establishmentRepo.findById(context.tenantId, establishmentId)
        if (!establishment) throw fail.tenantMismatch()
        const reactivation = reactivateEstablishment(establishment, context.userId)
        await establishmentRepo.reactivate(context.tenantId, establishmentId, reactivation)
      }
    })

    await app.register(orderRoutes, {
      createOrder: async (input, context) => {
        if (context.establishmentId === null) throw fail.validation('Établissement requis pour la commande')
        const tenant = await db.tenant.findFirst({ where: { id: context.tenantId }, select: { currency: true } })
        const currency = tenant?.currency === 'EUR' || tenant?.currency === 'USD' ? tenant.currency : 'XOF'
        const draft = buildOrderDraft(input, context, currency)
        return orderRepo.create(draft)
      },
      transitionOrder: async (orderId, input, context) => {
        if (context.establishmentId === null) throw fail.validation('Établissement requis pour la commande')
        const order = await orderRepo.findById(context.tenantId, context.establishmentId, orderId)
        if (!order) throw fail.tenantMismatch()
        const transition = applyOrderTransition(
          {
            orderState: order.orderState as 'DRAFT' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED',
            preparationState: order.preparationState as 'TO_PREPARE' | 'PREPARING' | 'PARTIALLY_READY' | 'READY',
            fulfilmentState: order.fulfilmentState as 'TO_HAND_OVER' | 'HANDED_OVER' | 'TO_ASSIGN' | 'EN_ROUTE' | 'DELIVERED' | 'INCIDENT',
            paymentState: order.paymentState as 'UNPAID' | 'PARTIALLY_PAID' | 'PAID' | 'PARTIALLY_REFUNDED' | 'REFUNDED'
          },
          input,
          context.userId
        )
        await orderRepo.applyTransition(context.tenantId, context.establishmentId, orderId, transition)
      },
      listOrders: async (query, context) => {
        if (context.establishmentId === null) throw fail.validation('Établissement requis pour la commande')
        return orderRepo.list(context.tenantId, context.establishmentId, query)
      },
      getOrder: async (orderId, context) => {
        if (context.establishmentId === null) throw fail.validation('Établissement requis pour la commande')
        return orderRepo.findDetail(context.tenantId, context.establishmentId, orderId)
      },
      createPublicOrder: async (input, slug, meta) => {
        const establishment = await siteRepo.resolvePublicEstablishment(slug)
        if (!establishment) throw fail.notFound('Restaurant introuvable')
        const decision = publicOrderLimiter.take(`${establishment.tenantId}:${meta.ip}`)
        if (!decision.allowed) throw fail.rateLimited()

        const tenant = await db.tenant.findFirst({
          where: { id: establishment.tenantId },
          select: { currency: true }
        })
        const currency =
          tenant?.currency === 'EUR' || tenant?.currency === 'USD' ? tenant.currency : 'XOF'

        const productIds = [...new Set(input.lines.map((line) => line.productId))]
        const products = await orderRepo.loadPublicProducts(
          establishment.tenantId,
          establishment.establishmentId,
          productIds
        )
        const lines = buildPublicOrderLines(input.lines, products)
        const notes =
          [
            input.notes,
            input.tableLabel ? `Table : ${input.tableLabel}` : null,
            input.deliveryAddress ? `Livraison : ${input.deliveryAddress}` : null
          ]
            .filter((value): value is string => typeof value === "string" && value.length > 0)
            .join('\n') || undefined

        const draft = buildOrderDraft(
          {
            channel: input.channel,
            requestedFor: input.requestedFor,
            notes,
            lines,
            idempotencyKey: input.idempotencyKey
          },
          { ...establishment, userId: null },
          currency
        )
        const trackingToken = deriveTrackingToken(
          env.JWT_SECRET,
          establishment.tenantId,
          input.idempotencyKey
        )
        const created = await orderRepo.create({
          ...draft,
          customerName: input.customerName,
          customerPhone: input.customerPhone,
          trackingTokenHash: hashOpaqueToken(trackingToken),
          trackingExpiresAt: new Date(
            Date.now() + env.PUBLIC_TRACKING_TTL_DAYS * 24 * 3_600_000
          ),
          source: 'PUBLIC_SITE'
        })
        return {
          id: created.id,
          trackingToken,
          trackingPath: `/r/${slug}/suivi/${trackingToken}`
        }
      },
      getPublicOrder: async (slug, token) => {
        const establishment = await siteRepo.resolvePublicEstablishment(slug)
        if (!establishment) return null
        const tracking = await orderRepo.findByTrackingToken(
          establishment.tenantId,
          establishment.establishmentId,
          hashOpaqueToken(token),
          new Date()
        )
        if (!tracking) return null
        const tenant = await db.tenant.findFirst({
          where: { id: establishment.tenantId },
          select: { currency: true }
        })
        return { ...tracking, currency: tenant?.currency ?? 'XOF' }
      }
    })

    await app.register(inventoryRoutes, {
      recordMovement: async (input, context) => {
        const draft = buildStockMovement(input, context)
        const current = await inventoryRepo.findIngredientQuantity(context.tenantId, draft.ingredientId)
        if (current === null) throw fail.tenantMismatch()
        const next = applyStockMovement(current, draft)
        return inventoryRepo.recordMovement(draft, current, next)
      },
      recordPhysicalCount: async (input, context) => {
        const current = await inventoryRepo.findIngredientQuantity(context.tenantId, input.ingredientId)
        if (current === null) throw fail.tenantMismatch()
        const result = buildPhysicalCount(
          { ...input, theoreticalQuantity: current },
          context
        )
        if (result.movement === null) return { movementId: null }
        const next = applyStockMovement(current, result.movement)
        const recorded = await inventoryRepo.recordMovement(result.movement, current, next)
        return { movementId: recorded.id }
      }
    })

    await app.register(productionRoutes, {
      createPlan: async (input, context) => productionRepo.createPlan(buildProductionPlan(input, context)),
      confirmPlan: async (planId, input, context) => {
        if (context.establishmentId === null) throw fail.validation('Établissement requis pour la production')
        const plan = await productionRepo.findPlan(context.tenantId, context.establishmentId, planId)
        if (!plan) throw fail.tenantMismatch()
        const confirmation = confirmProductionPlan(plan, input.targetQuantity, context.userId)
        await productionRepo.confirmPlan(context.tenantId, context.establishmentId, planId, confirmation)
      },
      recordBatch: async (input, context) => productionRepo.recordBatch(buildProductionBatch(input, context)),
      declareWaste: async (input, context) => productionRepo.declareWaste(declareWaste(input, context))
    })

    await app.register(deliveryRoutes, {
      createDelivery: async (input, context) => {
        if (context.establishmentId === null) throw fail.validation('Établissement requis pour la livraison')
        return deliveryRepo.create(buildDeliveryDraft(input, context))
      },
      assignCourier: async (deliveryId, courierId, context) => {
        if (context.establishmentId === null) throw fail.validation('Établissement requis pour la livraison')
        const delivery = await deliveryRepo.findDelivery(context.tenantId, context.establishmentId, deliveryId)
        if (!delivery) throw fail.tenantMismatch()
        const assignment = assignCourierRule(delivery, courierId, context.userId)
        await deliveryRepo.assignCourier(context.tenantId, context.establishmentId, deliveryId, assignment)
      },
      transitionDelivery: async (deliveryId, input, context) => {
        if (context.establishmentId === null) throw fail.validation('Établissement requis pour la livraison')
        const delivery = await deliveryRepo.findDelivery(context.tenantId, context.establishmentId, deliveryId)
        if (!delivery) throw fail.tenantMismatch()
        const transition = transitionDeliveryRule(delivery, input, context.userId)
        await deliveryRepo.appendTransition(context.tenantId, context.establishmentId, deliveryId, transition, context.userId)
      }
    })

    await app.register(expenseRoutes, {
      recordExpense: async (input, context) => {
        if (context.establishmentId === null) throw fail.validation('Établissement requis pour la dépense')
        return expenseRepo.create(buildExpenseDraft(input, context))
      },
      cancelExpense: async (expenseId, input, context) => {
        if (context.establishmentId === null) throw fail.validation('Établissement requis pour la dépense')
        const expense = await expenseRepo.findExpense(context.tenantId, context.establishmentId, expenseId)
        if (!expense) throw fail.tenantMismatch()
        const cancellation = cancelExpenseRule(expense, input, context.userId)
        await expenseRepo.cancel(context.tenantId, context.establishmentId, expenseId, cancellation)
      }
    })

    await app.register(reservationRoutes, {
      createReservation: async (input, context) => {
        if (context.establishmentId === null) throw fail.validation('Établissement requis pour la réservation')
        const scoped = { ...context, establishmentId: context.establishmentId }
        return reservationRepo.create(buildReservationDraft(input, scoped))
      },
      assignTable: async (reservationId, tableId, context) => {
        if (context.establishmentId === null) throw fail.validation('Établissement requis pour la réservation')
        const record = await reservationRepo.findReservation(context.tenantId, context.establishmentId, reservationId)
        if (!record) throw fail.tenantMismatch()
        const [tables, existing] = await Promise.all([
          reservationRepo.listTables(context.tenantId, context.establishmentId),
          reservationRepo.listActiveReservations(context.tenantId, context.establishmentId, record)
        ])
        const assignment = assignReservationTable(record, tableId, tables, existing, context.userId)
        await reservationRepo.assignTable(context.tenantId, context.establishmentId, reservationId, assignment)
      },
      transitionReservation: async (reservationId, input, context) => {
        if (context.establishmentId === null) throw fail.validation('Établissement requis pour la réservation')
        const record = await reservationRepo.findReservation(context.tenantId, context.establishmentId, reservationId)
        if (!record) throw fail.tenantMismatch()
        const [tables, existing] = await Promise.all([
          reservationRepo.listTables(context.tenantId, context.establishmentId),
          reservationRepo.listActiveReservations(context.tenantId, context.establishmentId, record)
        ])
        const transition = transitionReservationRule(record, input, tables, existing, context.userId)
        await reservationRepo.transition(context.tenantId, context.establishmentId, reservationId, transition)
      },
      createZone: async (input, context) => {
        if (context.establishmentId === null) throw fail.validation('Établissement requis pour la zone')
        const scoped = { ...context, establishmentId: context.establishmentId }
        const zones = await reservationRepo.listZones(scoped.tenantId, scoped.establishmentId)
        return reservationRepo.createZone(buildZoneDraft(input, scoped, zones))
      },
      createTable: async (input, context) => {
        if (context.establishmentId === null) throw fail.validation('Établissement requis pour la table')
        const scoped = { ...context, establishmentId: context.establishmentId }
        const [tables, zones] = await Promise.all([
          reservationRepo.listTables(scoped.tenantId, scoped.establishmentId),
          reservationRepo.listZones(scoped.tenantId, scoped.establishmentId)
        ])
        return reservationRepo.createTable(buildTableDraft(input, scoped, tables, zones))
      },
      resolvePublicEstablishment: async (slug) =>
        siteRepo.resolvePublicEstablishment(slug),
      createPublicReservation: async (input, context, meta) => {
        const decision = publicReservationLimiter.take(`${context.tenantId}:${meta.ip}`)
        if (!decision.allowed) throw fail.rateLimited()
        const draft = buildReservationDraft(input, { ...context, userId: null })
        const created = await reservationRepo.create(draft)
        const record = await reservationRepo.findReservation(
          context.tenantId,
          context.establishmentId,
          created.id
        )
        return {
          id: created.id,
          reservedAt: (record?.reservedAt ?? draft.reservedAt).toISOString(),
          durationMinutes: record?.durationMinutes ?? draft.durationMinutes,
          covers: record?.covers ?? draft.covers,
          state: record?.state ?? draft.state
        }
      }
    })

    await app.register(customerRoutes, {
      createCustomer: async (input, context) => {
        const draft = buildCustomerDraft(input, context)
        assertUniquePhone(draft.phone, await customerRepo.listPhones(context.tenantId))
        return customerRepo.create(draft)
      },
      updateCustomer: async (customerId, input, context) => {
        const current = await customerRepo.findCustomer(context.tenantId, customerId)
        if (!current) throw fail.tenantMismatch()
        const update = applyCustomerUpdate(current, input)
        assertUniquePhone(
          update.phone,
          await customerRepo.listPhones(context.tenantId, customerId)
        )
        await customerRepo.update(context.tenantId, customerId, update)
      },
      anonymizeCustomer: async (customerId, input, context) => {
        const customer = await customerRepo.findCustomer(context.tenantId, customerId)
        if (!customer) throw fail.tenantMismatch()
        const retainedOrderCount = await customerRepo.countOrders(context.tenantId, customerId)
        const anonymization = anonymizeCustomerRule(
          customer,
          input,
          context.userId,
          new Date(),
          retainedOrderCount
        )
        await customerRepo.anonymize(context.tenantId, customerId, anonymization)
      },
      searchCustomers: async (query, context) => {
        const customers = await customerRepo.listCustomers(context.tenantId)
        return customers
          .filter((customer) => matchesCustomerQuery(customer, query.q))
          .slice(0, query.limit)
      }
    })

    await app.register(mediaRoutes, {
      uploadMedia: async (input, context) => {
        const draft = buildMediaDraft(input, context, randomUUID(), env.MEDIA_MAX_BYTES)
        const url = await objectStorage.put(draft.storageKey, input.content, draft.mimeType)
        const asset = await mediaRepo.create(draft)
        return { id: asset.id, url, mimeType: draft.mimeType, sizeBytes: draft.sizeBytes }
      }
    })

    await app.register(siteRoutes, {
      getConfig: async (context) =>
        siteRepo.findConfig(context.tenantId, context.establishmentId),
      saveDraft: async (input, context) =>
        siteRepo.saveDraft(buildSiteDraft(input, context)),
      publish: async (context) => {
        assertPublishable(
          await siteRepo.findConfig(context.tenantId, context.establishmentId)
        )
        return siteRepo.publish(
          context.tenantId,
          context.establishmentId,
          context.userId,
          new Date()
        )
      },
      getPublicConfig: async (slug) => siteRepo.findPublicConfig(slug),
      getPublicMenu: async (slug) => siteRepo.findPublicMenu(slug),
      listTemplates: () => siteTemplates
    })

    await app.register(analyticsRoutes, {
      buildServiceJournal: async (day, context) => {
        const tenant = await db.tenant.findFirst({
          where: { id: context.tenantId },
          select: { timezone: true }
        })
        if (!tenant) throw fail.tenantMismatch()
        const input = await serviceJournalReader.read({
          tenantId: context.tenantId,
          establishmentId: context.establishmentId,
          timeZone: tenant.timezone,
          day
        })
        return buildServiceJournal(input, day)
      }
    })

    await app.register(cashRoutes, {
      listSessions: async (context) => {
        if (context.establishmentId === null) throw fail.validation('Établissement requis pour la caisse')
        return cashRepo.listSessionsByEstablishment(context.tenantId, context.establishmentId)
      },
      openSession: async (input, context) => {
        if (context.establishmentId === null) throw fail.validation('Établissement requis pour la caisse')
        const draft = buildCashSessionDraft(input, context)
        assertNoOpenSession(await cashRepo.listSessionsByEstablishment(context.tenantId, context.establishmentId))
        return cashRepo.openSession(draft)
      },
      closeSession: async (sessionId, input, context) => {
        if (context.establishmentId === null) throw fail.validation('Établissement requis pour la caisse')
        const session = await cashRepo.findSessionById(context.tenantId, context.establishmentId, sessionId)
        if (!session) throw fail.notFound('Session de caisse introuvable')
        const flow = await cashRepo.getCashFlow(context.tenantId, context.establishmentId, session)
        const expected = computeExpectedCashCents(flow)
        const closure = closeCashSessionRule(session, expected, input, context.userId)
        await cashRepo.closeSession(context.tenantId, context.establishmentId, sessionId, closure)
      }
    })

    await app.register(paymentRoutes, {
      recordPayment: async (input, context) => {
        if (context.establishmentId === null) throw fail.validation('Établissement requis pour le paiement')
        const draft = buildPaymentDraft(input, context)
        const snapshot = await paymentRepo.getOrderPaymentSnapshot(context.tenantId, context.establishmentId, input.orderId)
        if (!snapshot) throw fail.tenantMismatch()
        assertPaymentAllocation(snapshot.totalCents, snapshot.confirmedCents, draft.amountCents)
        return paymentRepo.createPayment(draft)
      },
      confirmPayment: async (paymentId, input, context) => {
        if (context.establishmentId === null) throw fail.validation('Établissement requis pour le paiement')
        const payment = await paymentRepo.findPaymentById(context.tenantId, paymentId)
        if (!payment) throw fail.tenantMismatch()
        const confirmation = confirmPaymentRule(payment, input, context.userId)
        await paymentRepo.confirmPayment(context.tenantId, context.establishmentId, paymentId, confirmation)
      },
      cancelPayment: async (paymentId, input, context) => {
        if (context.establishmentId === null) throw fail.validation('Établissement requis pour le paiement')
        const payment = await paymentRepo.findPaymentById(context.tenantId, paymentId)
        if (!payment) throw fail.tenantMismatch()
        const cancellation = cancelPendingPayment(payment, input.reason, context.userId)
        await paymentRepo.cancelPayment(context.tenantId, context.establishmentId, paymentId, cancellation)
      },
      refundPayment: async (paymentId, input, context) => {
        if (context.establishmentId === null) throw fail.validation('Établissement requis pour le paiement')
        const found = await paymentRepo.getPaymentConfirmedAmount(context.tenantId, paymentId)
        if (!found) throw fail.tenantMismatch()
        // vérifie que le paiement appartient à l'établissement via la commande
        const snapshot = await paymentRepo.getOrderPaymentSnapshot(context.tenantId, context.establishmentId, found.payment.orderId)
        if (!snapshot) throw fail.tenantMismatch()
        const draft = buildRefundDraft(found.payment, found.alreadyReservedCents, { ...input, paymentId }, context)
        return paymentRepo.createRefund(draft)
      },
      confirmRefund: async (paymentId, refundId, input, context) => {
        if (context.establishmentId === null) throw fail.validation('Établissement requis pour le paiement')
        const payment = await paymentRepo.findPaymentById(context.tenantId, paymentId)
        if (!payment) throw fail.tenantMismatch()
        const refund = await paymentRepo.findRefundById(context.tenantId, refundId)
        if (!refund || refund.paymentId !== paymentId) throw fail.tenantMismatch()
        const confirmation = confirmRefundRule(refund, payment, input, context.userId)
        await paymentRepo.confirmRefund(context.tenantId, context.establishmentId, refundId, confirmation)
      }
    })

    await app.register(catalogRoutes, {
      createCategory: async (input, context) => {
        const draft = buildCategoryDraft(input, context)
        if (context.establishmentId === null) throw fail.validation('Établissement requis pour le catalogue')
        const existing = await catalogRepo.listCategories(context.tenantId, context.establishmentId)
        assertUniqueCategoryName(draft.name, existing.map((c) => c.name))
        return catalogRepo.createCategory(draft)
      },
      createProduct: async (input, context) => {
        const draft = buildProductDraft(input, context)
        const names = await catalogRepo.listProductNamesByCategory(context.tenantId, draft.establishmentId, draft.categoryId)
        assertUniqueProductName(draft.name, names)
        return catalogRepo.createProduct(draft)
      },
      changeProductAvailability: async (productId, input, context) => {
        if (context.establishmentId === null) throw fail.validation('Établissement requis pour le catalogue')
        const product = await catalogRepo.findProductAvailability(context.tenantId, context.establishmentId, productId)
        if (!product) throw fail.tenantMismatch()
        const change = applyAvailabilityChange(product, input, context.userId)
        await catalogRepo.applyProductAvailabilityChange(context.tenantId, context.establishmentId, change)
      },
      closeCategory: async (categoryId, input, context) => {
        if (context.establishmentId === null) throw fail.validation('Établissement requis pour le catalogue')
        const categories = await catalogRepo.listCategories(context.tenantId, context.establishmentId)
        const products = await catalogRepo.listProductCategoryStates(context.tenantId, context.establishmentId)
        const closure = buildCategoryClosure(categoryId, categories, products, input, context.userId)
        const category = categories.find((c) => c.id === categoryId)
        if (!category) throw fail.tenantMismatch()
        await catalogRepo.closeCategory(context.tenantId, context.establishmentId, closure)
      }
    })

    await app.register(userRoutes, {
      inviteUser: async (input, context) => {
        const draft = buildUserInvitation(input, context)
        if (draft.establishmentId) {
          const establishment = await db.establishment.findFirst({ where: { id: draft.establishmentId, tenantId: context.tenantId }, select: { id: true } })
          if (!establishment) throw fail.tenantMismatch()
        }
        const existing = await userRepo.listUserIdentities(context.tenantId)
        assertUniqueUserIdentity(draft, existing)
        if (draft.email === null && env.NODE_ENV === 'production') {
          throw fail.validation("L'invitation par téléphone n'est pas encore disponible : renseignez un e-mail")
        }
        if (draft.email !== null && !mailSender.canDeliver) {
          throw fail.validation("L'envoi d'e-mail n'est pas configuré sur ce serveur")
        }

        const { token, hash } = createOpaqueToken()
        const activationExpiresAt = new Date(Date.now() + env.INVITATION_TTL_HOURS * 3_600_000)
        const result = await userRepo.invite({
          ...draft,
          activationTokenHash: hash,
          activationExpiresAt
        })

        const activationUrl = `${env.WEB_URL}/activation?token=${encodeURIComponent(token)}`
        if (result.activationRequired && draft.email !== null) {
          await mailSender.send({
            to: draft.email,
            subject: 'Activez votre accès RestauManager',
            text: [
              `Bonjour ${draft.name},`,
              '',
              'Un accès vient de vous être créé.',
              `Choisissez votre mot de passe : ${activationUrl}`,
              '',
              `Ce lien expire le ${activationExpiresAt.toLocaleString('fr-FR', { timeZone: 'Africa/Porto-Novo' })}.`,
              "Si vous n'êtes pas à l'origine de cette demande, ignorez ce message."
            ].join('\n')
          })
        }

        return {
          id: result.id,
          userId: result.userId,
          activationRequired: result.activationRequired,
          // Jamais de jeton dans la réponse en production.
          ...(env.NODE_ENV === 'production' || !result.activationRequired ? {} : { activationUrl })
        }
      },
      updateUserProfile: async (userId, input, context) => {
        const current = await userRepo.findUserIdentityById(context.tenantId, userId)
        if (!current) throw fail.tenantMismatch()
        const identities = (await userRepo.listUserIdentities(context.tenantId)).filter((u) => u.email !== current.email || u.phone !== current.phone)
        const update = updateUserProfile(current, input)
        assertUniqueUserIdentity({ email: update.email, phone: update.phone }, identities)
        await userRepo.updateProfile(context.tenantId, userId, update)
      },
      suspendMembership: async (membershipId, input, context) => {
        const membership = await userRepo.findMembershipById(context.tenantId, membershipId)
        if (!membership) throw fail.tenantMismatch()
        const activeOwnerCount = await userRepo.countActiveOwners(context.tenantId)
        const suspension = suspendMembership(membership, input, context.userId, activeOwnerCount)
        await userRepo.suspendMembership(context.tenantId, membershipId, suspension)
      },
      reactivateMembership: async (membershipId, context) => {
        const membership = await userRepo.findMembershipById(context.tenantId, membershipId)
        if (!membership) throw fail.tenantMismatch()
        const reactivation = reactivateMembership(membership, context.userId)
        await userRepo.reactivateMembership(context.tenantId, membershipId, reactivation)
      },
      revokeMembership: async (membershipId, input, context) => {
        const membership = await userRepo.findMembershipById(context.tenantId, membershipId)
        if (!membership) throw fail.tenantMismatch()
        const activeOwnerCount = await userRepo.countActiveOwners(context.tenantId)
        const revocation = revokeMembership(membership, input, context.userId, activeOwnerCount)
        await userRepo.revokeMembership(context.tenantId, membershipId, revocation)
      },
      changeMembershipRole: async (membershipId, input, context) => {
        const membership = await userRepo.findMembershipById(context.tenantId, membershipId)
        if (!membership) throw fail.tenantMismatch()
        const activeOwnerCount = await userRepo.countActiveOwners(context.tenantId)
        const change = changeMembershipRole(membership, input, context.userId, activeOwnerCount)
        await userRepo.changeMembershipRole(context.tenantId, membershipId, change)
      }
    })
  }

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof AppError) {
      void reply.status(error.statusCode).send({
        error: { code: error.code, message: error.message, details: error.details }
      })
      return
    }
    request.log.error(error)
    void reply.status(500).send({ error: { code: 'INTERNAL_ERROR', message: 'Erreur interne' } })
  })

  app.get('/health', async () => ({ status: 'ok', app: 'RestauManager API', version: '2.0.0' }))

  app.get('/health/ready', async (_request, reply) => {
    try {
      await prisma.$queryRaw`SELECT 1`
      return { status: 'ready' }
    } catch {
      return reply.status(503).send({ status: 'unavailable' })
    }
  })

  return app
}
