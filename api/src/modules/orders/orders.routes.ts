import type { FastifyInstance } from 'fastify'
import { authenticate, requirePermissionFor } from '../../shared/authorization/authenticate'
import { requireTenant, type TenantContext } from '../../shared/authorization/context'
import { parseOrThrow } from '../../shared/validation/schemas'
import { createOrderSchema } from './orders.schema'
import type { CreateOrderInput } from './orders.types'

export interface OrderRoutesDependencies {
  createOrder(input: CreateOrderInput, context: TenantContext): Promise<{ id: string }>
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
}
