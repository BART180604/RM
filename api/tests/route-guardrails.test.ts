import assert from 'node:assert/strict'
import test from 'node:test'
import fastifyJwt from '@fastify/jwt'
import Fastify, { type FastifyInstance } from 'fastify'
import { AppError } from '../src/shared/errors/app-error'
import { customerRoutes } from '../src/modules/customers/customers.routes'
import { orderRoutes } from '../src/modules/orders/orders.routes'
import { reservationRoutes } from '../src/modules/reservations/reservations.routes'
import { userRoutes } from '../src/modules/users/users.routes'
import { analyticsRoutes } from '../src/modules/analytics/analytics.routes'
import { buildServiceJournal } from '../src/modules/analytics/analytics.service'
import { cashRoutes } from '../src/modules/cash/cash.routes'
import { catalogRoutes } from '../src/modules/catalog/catalog.routes'
import { deliveryRoutes } from '../src/modules/deliveries/deliveries.routes'
import { establishmentRoutes } from '../src/modules/establishments/establishments.routes'
import { expenseRoutes } from '../src/modules/expenses/expenses.routes'
import { inventoryRoutes } from '../src/modules/inventory/inventory.routes'
import { paymentRoutes } from '../src/modules/payments/payments.routes'
import { productionRoutes } from '../src/modules/production/production.routes'
import { tenantRoutes } from '../src/modules/tenants/tenants.routes'
import type { TenantContext } from '../src/shared/authorization/context'

const SECRET = 'secret-de-test-suffisamment-long-pour-signer'
const USER_ID = '33333333-3333-4333-8333-333333333333'
const TENANT_ID = '11111111-1111-4111-8111-111111111111'
const ESTABLISHMENT_ID = '22222222-2222-4222-8222-222222222222'
const SESSION_ID = '44444444-4444-4444-8444-444444444444'
const RESOURCE_ID = '55555555-5555-4555-8555-555555555555'

async function buildTestApp(): Promise<FastifyInstance> {
  const app = Fastify({ logger: false })
  await app.register(fastifyJwt, { secret: SECRET })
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
  return app
}

function accessToken(
  app: FastifyInstance,
  overrides: Record<string, unknown> = {}
): string {
  return app.jwt.sign(
    {
      sub: USER_ID,
      tenantId: TENANT_ID,
      establishmentId: ESTABLISHMENT_ID,
      roles: ['OWNER'],
      sessionId: SESSION_ID,
      tokenUse: 'access',
      ...overrides
    },
    { expiresIn: '15m' }
  )
}

function headers(app: FastifyInstance, overrides: Record<string, unknown> = {}) {
  return { authorization: `Bearer ${accessToken(app, overrides)}` }
}

function orderPayload() {
  return {
    channel: 'ON_SITE',
    idempotencyKey: 'cle-idempotente-2026',
    lines: [
      { productNameSnapshot: 'Jollof', unitPriceCents: 1500, quantity: 1, options: [] }
    ]
  }
}

test('la route de commande exige un jeton d accès et la permission de création', async () => {
  const app = await buildTestApp()
  const calls: { context: TenantContext }[] = []
  await app.register(orderRoutes, {
    createOrder: async (_input, context) => {
      calls.push({ context })
      return { id: RESOURCE_ID }
    }
  })

  const anonymous = await app.inject({ method: 'POST', url: '/orders', payload: orderPayload() })
  assert.equal(anonymous.statusCode, 401)

  const refreshToken = await app.inject({
    method: 'POST',
    url: '/orders',
    headers: headers(app, { tokenUse: 'refresh' }),
    payload: orderPayload()
  })
  assert.equal(refreshToken.statusCode, 401)

  const forbidden = await app.inject({
    method: 'POST',
    url: '/orders',
    headers: headers(app, { roles: ['COURIER'] }),
    payload: orderPayload()
  })
  assert.equal(forbidden.statusCode, 403)

  const created = await app.inject({
    method: 'POST',
    url: '/orders',
    headers: headers(app),
    payload: orderPayload()
  })
  assert.equal(created.statusCode, 201)
  assert.deepEqual(JSON.parse(created.body), { id: RESOURCE_ID })
  assert.equal(calls.length, 1)
  assert.equal(calls[0].context.tenantId, TENANT_ID)
  assert.equal(calls[0].context.establishmentId, ESTABLISHMENT_ID)
  assert.equal(calls[0].context.userId, USER_ID)

  await app.close()
})

test('le corps d une requête ne peut pas choisir le tenant', async () => {
  const app = await buildTestApp()
  await app.register(orderRoutes, { createOrder: async () => ({ id: RESOURCE_ID }) })

  const response = await app.inject({
    method: 'POST',
    url: '/orders',
    headers: headers(app),
    payload: { ...orderPayload(), tenantId: TENANT_ID }
  })
  assert.equal(response.statusCode, 400)
  assert.equal(JSON.parse(response.body).error.code, 'VALIDATION_ERROR')

  await app.close()
})

test('l invitation d utilisateur exige un propriétaire ou un gestionnaire habilité', async () => {
  const app = await buildTestApp()
  const calls: { context: TenantContext; role: string }[] = []
  await app.register(userRoutes, {
    inviteUser: async (input, context) => {
      calls.push({ context, role: input.role })
      return { id: RESOURCE_ID }
    },
    updateUserProfile: async () => undefined,
    suspendMembership: async () => undefined,
    reactivateMembership: async () => undefined,
    revokeMembership: async () => undefined,
    changeMembershipRole: async () => undefined
  })

  const payload = { name: 'Awa Houngbo', email: 'awa@example.com', role: 'WAITER' }

  const forbidden = await app.inject({
    method: 'POST',
    url: '/users/invitations',
    headers: headers(app, { roles: ['WAITER'] }),
    payload
  })
  assert.equal(forbidden.statusCode, 403)

  const ownerRole = await app.inject({
    method: 'POST',
    url: '/users/invitations',
    headers: headers(app),
    payload: { ...payload, role: 'OWNER' }
  })
  assert.equal(ownerRole.statusCode, 400)

  const created = await app.inject({
    method: 'POST',
    url: '/users/invitations',
    headers: headers(app),
    payload
  })
  assert.equal(created.statusCode, 201)
  assert.equal(calls.length, 1)
  assert.equal(calls[0].role, 'WAITER')
  assert.equal(calls[0].context.tenantId, TENANT_ID)

  await app.close()
})

test('le journal de service exige un établissement actif et une journée valide', async () => {
  const app = await buildTestApp()
  const seen: { day: string; establishmentId: string }[] = []
  await app.register(analyticsRoutes, {
    buildServiceJournal: async (day, context) => {
      seen.push({ day, establishmentId: context.establishmentId })
      return buildServiceJournal(
        {
          timeZone: 'Africa/Porto-Novo',
          orders: [],
          payments: [],
          refunds: [],
          cashSessions: [],
          productionRecords: [],
          stockCounts: []
        },
        day
      )
    }
  })

  const forbidden = await app.inject({
    method: 'GET',
    url: '/analytics/service-journal?day=2026-12-08',
    headers: headers(app, { roles: ['WAITER'] })
  })
  assert.equal(forbidden.statusCode, 403)

  const withoutEstablishment = await app.inject({
    method: 'GET',
    url: '/analytics/service-journal?day=2026-12-08',
    headers: headers(app, { establishmentId: null })
  })
  assert.equal(withoutEstablishment.statusCode, 400)

  const invalidDay = await app.inject({
    method: 'GET',
    url: '/analytics/service-journal?day=08-12-2026',
    headers: headers(app)
  })
  assert.equal(invalidDay.statusCode, 400)

  const injectedTenant = await app.inject({
    method: 'GET',
    url: `/analytics/service-journal?day=2026-12-08&tenantId=${TENANT_ID}`,
    headers: headers(app)
  })
  assert.equal(injectedTenant.statusCode, 400)

  const ok = await app.inject({
    method: 'GET',
    url: '/analytics/service-journal?day=2026-12-08',
    headers: headers(app)
  })
  assert.equal(ok.statusCode, 200)
  assert.equal(JSON.parse(ok.body).day, '2026-12-08')
  assert.deepEqual(seen, [{ day: '2026-12-08', establishmentId: ESTABLISHMENT_ID }])

  await app.close()
})

test('la création de réservation ignore toute table fournie et exige un établissement', async () => {
  const app = await buildTestApp()
  await app.register(reservationRoutes, {
    createReservation: async () => ({ id: RESOURCE_ID }),
    assignTable: async () => undefined,
    transitionReservation: async () => undefined,
    createZone: async () => ({ id: RESOURCE_ID }),
    createTable: async () => ({ id: RESOURCE_ID })
  })

  const payload = {
    clientName: 'Awa Houngbo',
    phone: '+229 01 02 03 04',
    reservedAt: '2026-12-08T19:00:00.000Z',
    covers: 4,
    idempotencyKey: 'reservation-2026-0001'
  }

  const withoutEstablishment = await app.inject({
    method: 'POST',
    url: '/reservations',
    headers: headers(app, { establishmentId: null }),
    payload
  })
  assert.equal(withoutEstablishment.statusCode, 400)

  const withTable = await app.inject({
    method: 'POST',
    url: '/reservations',
    headers: headers(app),
    payload: { ...payload, tableId: RESOURCE_ID }
  })
  assert.equal(withTable.statusCode, 400)

  const created = await app.inject({
    method: 'POST',
    url: '/reservations',
    headers: headers(app),
    payload
  })
  assert.equal(created.statusCode, 201)

  await app.close()
})

test('le carnet client exige la permission de lecture et un filtre de recherche', async () => {
  const app = await buildTestApp()
  await app.register(customerRoutes, {
    createCustomer: async () => ({ id: RESOURCE_ID }),
    updateCustomer: async () => undefined,
    anonymizeCustomer: async () => undefined,
    searchCustomers: async (query) => ({ query })
  })

  const anonymous = await app.inject({ method: 'GET', url: '/customers?q=awa' })
  assert.equal(anonymous.statusCode, 401)

  const withoutQuery = await app.inject({
    method: 'GET',
    url: '/customers',
    headers: headers(app)
  })
  assert.equal(withoutQuery.statusCode, 400)

  const searched = await app.inject({
    method: 'GET',
    url: '/customers?q=awa',
    headers: headers(app)
  })
  assert.equal(searched.statusCode, 200)
  assert.deepEqual(JSON.parse(searched.body), { query: { q: 'awa', limit: 20 } })

  await app.close()
})

test('les routes de paiement séparent enregistrement et confirmation', async () => {
  const app = await buildTestApp()
  const recorded: { orderId: string; context: TenantContext }[] = []
  await app.register(paymentRoutes, {
    recordPayment: async (input, context) => {
      recorded.push({ orderId: input.orderId, context })
      return { id: RESOURCE_ID }
    },
    confirmPayment: async () => undefined,
    cancelPayment: async () => undefined,
    refundPayment: async () => ({ id: RESOURCE_ID }),
    confirmRefund: async () => undefined
  })

  const payload = { method: 'CASH', amountCents: 2000, idempotencyKey: 'paiement-2026-0001' }

  const waiter = await app.inject({
    method: 'POST',
    url: `/orders/${RESOURCE_ID}/payments`,
    headers: headers(app, { roles: ['WAITER'] }),
    payload
  })
  assert.equal(waiter.statusCode, 403)

  const injectedOrder = await app.inject({
    method: 'POST',
    url: `/orders/${RESOURCE_ID}/payments`,
    headers: headers(app),
    payload: { ...payload, orderId: RESOURCE_ID }
  })
  assert.equal(injectedOrder.statusCode, 400)

  const created = await app.inject({
    method: 'POST',
    url: `/orders/${RESOURCE_ID}/payments`,
    headers: headers(app, { roles: ['CASHIER'] }),
    payload
  })
  assert.equal(created.statusCode, 201)
  assert.equal(recorded.length, 1)
  assert.equal(recorded[0].orderId, RESOURCE_ID)
  assert.equal(recorded[0].context.tenantId, TENANT_ID)

  const cashierCannotConfirm = await app.inject({
    method: 'POST',
    url: `/payments/${RESOURCE_ID}/confirmation`,
    headers: headers(app, { roles: ['CASHIER'] }),
    payload: { providerVerified: true }
  })
  assert.equal(cashierCannotConfirm.statusCode, 403)

  const confirmed = await app.inject({
    method: 'POST',
    url: `/payments/${RESOURCE_ID}/confirmation`,
    headers: headers(app),
    payload: { providerVerified: true }
  })
  assert.equal(confirmed.statusCode, 204)

  await app.close()
})

test('la caisse exige les permissions d ouverture et de clôture', async () => {
  const app = await buildTestApp()
  const closed: string[] = []
  await app.register(cashRoutes, {
    openSession: async () => ({ id: RESOURCE_ID }),
    closeSession: async (sessionId) => {
      closed.push(sessionId)
    }
  })

  const waiter = await app.inject({
    method: 'POST',
    url: '/cash/sessions',
    headers: headers(app, { roles: ['WAITER'] }),
    payload: { openingAmountCents: 10000 }
  })
  assert.equal(waiter.statusCode, 403)

  const opened = await app.inject({
    method: 'POST',
    url: '/cash/sessions',
    headers: headers(app, { roles: ['CASHIER'] }),
    payload: { openingAmountCents: 10000 }
  })
  assert.equal(opened.statusCode, 201)

  const invalidCount = await app.inject({
    method: 'POST',
    url: `/cash/sessions/${RESOURCE_ID}/closure`,
    headers: headers(app, { roles: ['CASHIER'] }),
    payload: { countedAmountCents: -5 }
  })
  assert.equal(invalidCount.statusCode, 400)

  const closedResponse = await app.inject({
    method: 'POST',
    url: `/cash/sessions/${RESOURCE_ID}/closure`,
    headers: headers(app, { roles: ['CASHIER'] }),
    payload: { countedAmountCents: 9800, reason: 'Écart de rendu' }
  })
  assert.equal(closedResponse.statusCode, 204)
  assert.deepEqual(closed, [RESOURCE_ID])

  await app.close()
})

test('un coursier ne peut pas affecter un coursier', async () => {
  const app = await buildTestApp()
  await app.register(deliveryRoutes, {
    createDelivery: async () => ({ id: RESOURCE_ID }),
    assignCourier: async () => undefined,
    transitionDelivery: async () => undefined
  })

  const forbidden = await app.inject({
    method: 'POST',
    url: `/deliveries/${RESOURCE_ID}/assignment`,
    headers: headers(app, { roles: ['COURIER'] }),
    payload: { courierId: USER_ID }
  })
  assert.equal(forbidden.statusCode, 403)

  const assigned = await app.inject({
    method: 'POST',
    url: `/deliveries/${RESOURCE_ID}/assignment`,
    headers: headers(app),
    payload: { courierId: USER_ID }
  })
  assert.equal(assigned.statusCode, 204)

  await app.close()
})

test('une dépense exige un montant entier positif', async () => {
  const app = await buildTestApp()
  await app.register(expenseRoutes, {
    recordExpense: async () => ({ id: RESOURCE_ID }),
    cancelExpense: async () => undefined
  })

  const payload = {
    category: 'INGREDIENTS',
    amountCents: 2500,
    spentAt: '2026-12-08T09:00:00.000Z',
    paidFrom: 'CASH'
  }

  const waiter = await app.inject({
    method: 'POST',
    url: '/expenses',
    headers: headers(app, { roles: ['WAITER'] }),
    payload
  })
  assert.equal(waiter.statusCode, 403)

  const decimal = await app.inject({
    method: 'POST',
    url: '/expenses',
    headers: headers(app, { roles: ['CASHIER'] }),
    payload: { ...payload, amountCents: 2500.5 }
  })
  assert.equal(decimal.statusCode, 400)

  const recorded = await app.inject({
    method: 'POST',
    url: '/expenses',
    headers: headers(app, { roles: ['CASHIER'] }),
    payload
  })
  assert.equal(recorded.statusCode, 201)

  await app.close()
})

test('la carte exige la permission de gestion et un prix entier', async () => {
  const app = await buildTestApp()
  await app.register(catalogRoutes, {
    createCategory: async () => ({ id: RESOURCE_ID }),
    createProduct: async () => ({ id: RESOURCE_ID }),
    changeProductAvailability: async () => undefined,
    closeCategory: async () => undefined
  })

  const payload = { categoryId: RESOURCE_ID, name: 'Poulet braisé', priceCents: 2500 }

  const cook = await app.inject({
    method: 'POST',
    url: '/catalog/products',
    headers: headers(app, { roles: ['COOK'] }),
    payload
  })
  assert.equal(cook.statusCode, 403)

  const decimal = await app.inject({
    method: 'POST',
    url: '/catalog/products',
    headers: headers(app),
    payload: { ...payload, priceCents: 2500.5 }
  })
  assert.equal(decimal.statusCode, 400)

  const created = await app.inject({
    method: 'POST',
    url: '/catalog/products',
    headers: headers(app),
    payload
  })
  assert.equal(created.statusCode, 201)

  await app.close()
})

test('la production sépare planification et confirmation', async () => {
  const app = await buildTestApp()
  await app.register(productionRoutes, {
    createPlan: async () => ({ id: RESOURCE_ID }),
    confirmPlan: async () => undefined,
    recordBatch: async () => ({ id: RESOURCE_ID }),
    declareWaste: async () => undefined
  })

  const plan = {
    productId: RESOURCE_ID,
    serviceDate: '2026-12-08',
    serviceLabel: 'Déjeuner',
    targetQuantity: 10
  }

  const planned = await app.inject({
    method: 'POST',
    url: '/production/plans',
    headers: headers(app, { roles: ['COOK'] }),
    payload: plan
  })
  assert.equal(planned.statusCode, 201)

  const cookCannotConfirm = await app.inject({
    method: 'POST',
    url: `/production/plans/${RESOURCE_ID}/confirmation`,
    headers: headers(app, { roles: ['COOK'] }),
    payload: { targetQuantity: 10 }
  })
  assert.equal(cookCannotConfirm.statusCode, 403)

  const confirmed = await app.inject({
    method: 'POST',
    url: `/production/plans/${RESOURCE_ID}/confirmation`,
    headers: headers(app),
    payload: { targetQuantity: 10 }
  })
  assert.equal(confirmed.statusCode, 204)

  await app.close()
})

test('un mouvement de stock exige la permission d ajustement et refuse un tenant injecté', async () => {
  const app = await buildTestApp()
  await app.register(inventoryRoutes, {
    recordMovement: async () => ({ id: RESOURCE_ID }),
    recordPhysicalCount: async () => ({ movementId: null })
  })

  const payload = { ingredientId: RESOURCE_ID, type: 'INTAKE', quantity: 5 }

  const cook = await app.inject({
    method: 'POST',
    url: '/inventory/movements',
    headers: headers(app, { roles: ['COOK'] }),
    payload
  })
  assert.equal(cook.statusCode, 403)

  const injected = await app.inject({
    method: 'POST',
    url: '/inventory/movements',
    headers: headers(app),
    payload: { ...payload, tenantId: TENANT_ID }
  })
  assert.equal(injected.statusCode, 400)

  const recorded = await app.inject({
    method: 'POST',
    url: '/inventory/movements',
    headers: headers(app),
    payload
  })
  assert.equal(recorded.statusCode, 201)

  await app.close()
})

test('seul un propriétaire gère les tenants et les établissements', async () => {
  const app = await buildTestApp()
  await app.register(tenantRoutes, {
    createTenant: async () => ({ id: RESOURCE_ID }),
    suspendTenant: async () => undefined,
    reactivateTenant: async () => undefined
  })
  await app.register(establishmentRoutes, {
    createEstablishment: async () => ({ id: RESOURCE_ID }),
    deactivateEstablishment: async () => undefined,
    reactivateEstablishment: async () => undefined
  })

  const managerTenant = await app.inject({
    method: 'POST',
    url: '/tenants',
    headers: headers(app, { roles: ['MANAGER'] }),
    payload: { name: 'Maquis du Port', slug: 'maquis-du-port' }
  })
  assert.equal(managerTenant.statusCode, 403)

  const ownerTenant = await app.inject({
    method: 'POST',
    url: '/tenants',
    headers: headers(app),
    payload: { name: 'Maquis du Port', slug: 'maquis-du-port' }
  })
  assert.equal(ownerTenant.statusCode, 201)

  const establishment = await app.inject({
    method: 'POST',
    url: '/establishments',
    headers: headers(app),
    payload: { name: 'Maquis du Port' }
  })
  assert.equal(establishment.statusCode, 201)

  await app.close()
})
