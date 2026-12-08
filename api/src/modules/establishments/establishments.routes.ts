import type { FastifyInstance } from 'fastify'
import { authenticate, requirePermissionFor } from '../../shared/authorization/authenticate'
import { requireTenant, type TenantContext } from '../../shared/authorization/context'
import { idParamSchema, parseOrThrow } from '../../shared/validation/schemas'
import {
  createEstablishmentSchema,
  establishmentDeactivationSchema
} from './establishments.schema'
import type {
  CreateEstablishmentInput,
  EstablishmentDeactivationInput
} from './establishments.types'

export interface EstablishmentRoutesDependencies {
  createEstablishment(
    input: CreateEstablishmentInput,
    context: TenantContext
  ): Promise<{ id: string }>
  deactivateEstablishment(
    establishmentId: string,
    input: EstablishmentDeactivationInput,
    context: TenantContext
  ): Promise<void>
  reactivateEstablishment(establishmentId: string, context: TenantContext): Promise<void>
}

export async function establishmentRoutes(
  app: FastifyInstance,
  deps: EstablishmentRoutesDependencies
): Promise<void> {
  app.post(
    '/establishments',
    { preHandler: [authenticate, requirePermissionFor('tenants:manage')] },
    async (request, reply) => {
      const context = requireTenant(request)
      const body = parseOrThrow(createEstablishmentSchema, request.body)
      const result = await deps.createEstablishment(body, context)
      return reply.code(201).send(result)
    }
  )

  app.post(
    '/establishments/:id/deactivation',
    { preHandler: [authenticate, requirePermissionFor('tenants:manage')] },
    async (request, reply) => {
      const context = requireTenant(request)
      const { id } = parseOrThrow(idParamSchema, request.params)
      const body = parseOrThrow(establishmentDeactivationSchema, request.body)
      await deps.deactivateEstablishment(id, body, context)
      return reply.code(204).send()
    }
  )

  app.post(
    '/establishments/:id/reactivation',
    { preHandler: [authenticate, requirePermissionFor('tenants:manage')] },
    async (request, reply) => {
      const context = requireTenant(request)
      const { id } = parseOrThrow(idParamSchema, request.params)
      await deps.reactivateEstablishment(id, context)
      return reply.code(204).send()
    }
  )
}
