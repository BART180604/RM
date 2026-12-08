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
