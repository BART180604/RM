import type { FastifyInstance } from 'fastify'
import { authenticate, requirePermissionFor } from '../../shared/authorization/authenticate'
import { requirePermission, requireTenant, type TenantContext } from '../../shared/authorization/context'
import { fail } from '../../shared/errors/app-error'
import { idParamSchema, parseOrThrow } from '../../shared/validation/schemas'
import {
  createOrderSchema,
  listOrdersQuerySchema,
  orderTransitionSchema,
  publicOrderParamsSchema,
  publicOrderSchema,
  publicTrackingParamsSchema
} from './orders.schema'
import type {
  CreateOrderInput,
  OrderDetail,
  OrderState,
  OrderSummary,
  PublicOrderInput,
  PublicOrderTrackingView,
  TransitionInput
} from './orders.types'

export interface OrderRoutesDependencies {
  createOrder(input: CreateOrderInput, context: TenantContext): Promise<{ id: string }>
  transitionOrder(orderId: string, input: TransitionInput, context: TenantContext): Promise<void>
  listOrders(
    query: { limit: number; orderState?: OrderState },
    context: TenantContext
  ): Promise<OrderSummary[]>
  getOrder(orderId: string, context: TenantContext): Promise<OrderDetail | null>
  createPublicOrder(
    input: PublicOrderInput,
    slug: string,
    meta: { ip: string }
  ): Promise<{ id: string; trackingToken: string; trackingPath: string }>
  getPublicOrder(slug: string, token: string): Promise<PublicOrderTrackingView | null>
}

export async function orderRoutes(app: FastifyInstance, deps: OrderRoutesDependencies): Promise<void> {
  app.get(
    '/orders',
    { preHandler: [authenticate, requirePermissionFor('orders:read')] },
    async (request) => {
      const context = requireTenant(request)
      const query = parseOrThrow(listOrdersQuerySchema, request.query)
      return deps.listOrders(query, context)
    }
  )

  app.get(
    '/orders/:id',
    { preHandler: [authenticate, requirePermissionFor('orders:read')] },
    async (request) => {
      const context = requireTenant(request)
      const { id } = parseOrThrow(idParamSchema, request.params)
      const order = await deps.getOrder(id, context)
      if (!order) throw fail.notFound('Commande introuvable')
      return order
    }
  )

  app.post(
    '/orders',
    { preHandler: [authenticate, requirePermissionFor('orders:create')] },
    async (request, reply) => {
      const context = requireTenant(request)
      const body = parseOrThrow(createOrderSchema, request.body)
      const result = await deps.createOrder(body, context)
      return reply.code(201).send(result)
    }
  )

  app.post(
    '/orders/:id/transitions',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const context = requireTenant(request)
      const { id } = parseOrThrow(idParamSchema, request.params)
      const body = parseOrThrow(orderTransitionSchema, request.body)
      const isCancel = body.dimension === 'ORDER' && body.toState === 'CANCELLED'
      requirePermission(request, isCancel ? 'orders:cancel' : 'orders:modify')
      if (body.dimension === 'ORDER' && body.toState !== 'CANCELLED' && !context.permissions.has('orders:modify')) {
        throw fail.forbidden()
      }
      await deps.transitionOrder(id, body, context)
      return reply.code(204).send()
    }
  )

  // Commande depuis le site public : aucun jeton, prix reconstruits côté serveur.
  app.post('/site/public/:slug/orders', async (request, reply) => {
    const { slug } = parseOrThrow(publicOrderParamsSchema, request.params)
    const body = parseOrThrow(publicOrderSchema, request.body)
    const result = await deps.createPublicOrder(body, slug, { ip: request.ip })
    return reply.code(201).send(result)
  })

  app.get('/site/public/:slug/orders/:token', async (request, reply) => {
    const { slug, token } = parseOrThrow(publicTrackingParamsSchema, request.params)
    const order = await deps.getPublicOrder(slug, token)
    if (order === null) {
      return reply.code(404).send({
        error: { code: 'NOT_FOUND', message: 'Commande introuvable' }
      })
    }
    return reply.code(200).send(order)
  })
}
