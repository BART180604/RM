import type { FastifyInstance } from 'fastify'
import { authenticate, requirePermissionFor } from '../../shared/authorization/authenticate'
import { requireTenant, type TenantContext } from '../../shared/authorization/context'
import { idParamSchema, parseOrThrow } from '../../shared/validation/schemas'
import {
  assignCourierSchema,
  createDeliverySchema,
  deliveryTransitionSchema
} from './deliveries.schema'
import type {
  CreateDeliveryInput,
  DeliveryTransitionInput
} from './deliveries.types'

export interface DeliveryRoutesDependencies {
  createDelivery(
    input: CreateDeliveryInput,
    context: TenantContext
  ): Promise<{ id: string }>
  assignCourier(
    deliveryId: string,
    courierId: string,
    context: TenantContext
  ): Promise<void>
  transitionDelivery(
    deliveryId: string,
    input: DeliveryTransitionInput,
    context: TenantContext
  ): Promise<void>
}

export async function deliveryRoutes(
  app: FastifyInstance,
  deps: DeliveryRoutesDependencies
): Promise<void> {
  app.post(
    '/deliveries',
    { preHandler: [authenticate, requirePermissionFor('deliveries:update')] },
    async (request, reply) => {
      const context = requireTenant(request)
      const body = parseOrThrow(createDeliverySchema, request.body)
      const result = await deps.createDelivery(body, context)
      return reply.code(201).send(result)
    }
  )

  app.post(
    '/deliveries/:id/assignment',
    { preHandler: [authenticate, requirePermissionFor('deliveries:assign')] },
    async (request, reply) => {
      const context = requireTenant(request)
      const { id } = parseOrThrow(idParamSchema, request.params)
      const body = parseOrThrow(assignCourierSchema, request.body)
      await deps.assignCourier(id, body.courierId, context)
      return reply.code(204).send()
    }
  )

  app.post(
    '/deliveries/:id/transitions',
    { preHandler: [authenticate, requirePermissionFor('deliveries:update')] },
    async (request, reply) => {
      const context = requireTenant(request)
      const { id } = parseOrThrow(idParamSchema, request.params)
      const body = parseOrThrow(deliveryTransitionSchema, request.body)
      await deps.transitionDelivery(id, body, context)
      return reply.code(204).send()
    }
  )
}
