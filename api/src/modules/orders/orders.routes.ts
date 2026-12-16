import type { FastifyInstance } from 'fastify'
import { authenticate, requirePermissionFor } from '../../shared/authorization/authenticate'
import { requirePermission, requireTenant, type TenantContext } from '../../shared/authorization/context'
import { fail } from '../../shared/errors/app-error'
import { idParamSchema, parseOrThrow } from '../../shared/validation/schemas'
import { createOrderSchema, orderTransitionSchema } from './orders.schema'
import type { CreateOrderInput, TransitionInput } from './orders.types'

export interface OrderRoutesDependencies {
  createOrder(input: CreateOrderInput, context: TenantContext): Promise<{ id: string }>
  transitionOrder(orderId: string, input: TransitionInput, context: TenantContext): Promise<void>
}

export async function orderRoutes(app: FastifyInstance, deps: OrderRoutesDependencies): Promise<void> {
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
}
