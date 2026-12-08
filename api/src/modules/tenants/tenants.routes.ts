import type { FastifyInstance } from 'fastify'
import { authenticate, requirePermissionFor } from '../../shared/authorization/authenticate'
import { requireTenant, type TenantContext } from '../../shared/authorization/context'
import { idParamSchema, parseOrThrow } from '../../shared/validation/schemas'
import { createTenantSchema, tenantSuspensionSchema } from './tenants.schema'
import type { CreateTenantInput, TenantSuspensionInput } from './tenants.types'

export interface TenantRoutesDependencies {
  createTenant(input: CreateTenantInput, context: TenantContext): Promise<{ id: string }>
  suspendTenant(
    tenantId: string,
    input: TenantSuspensionInput,
    context: TenantContext
  ): Promise<void>
  reactivateTenant(tenantId: string, context: TenantContext): Promise<void>
}

export async function tenantRoutes(
  app: FastifyInstance,
  deps: TenantRoutesDependencies
): Promise<void> {
  app.post(
    '/tenants',
    { preHandler: [authenticate, requirePermissionFor('tenants:manage')] },
    async (request, reply) => {
      const context = requireTenant(request)
      const body = parseOrThrow(createTenantSchema, request.body)
      const result = await deps.createTenant(body, context)
      return reply.code(201).send(result)
    }
  )

  app.post(
    '/tenants/:id/suspension',
    { preHandler: [authenticate, requirePermissionFor('tenants:manage')] },
    async (request, reply) => {
      const context = requireTenant(request)
      const { id } = parseOrThrow(idParamSchema, request.params)
      const body = parseOrThrow(tenantSuspensionSchema, request.body)
      await deps.suspendTenant(id, body, context)
      return reply.code(204).send()
    }
  )

  app.post(
    '/tenants/:id/reactivation',
    { preHandler: [authenticate, requirePermissionFor('tenants:manage')] },
    async (request, reply) => {
      const context = requireTenant(request)
      const { id } = parseOrThrow(idParamSchema, request.params)
      await deps.reactivateTenant(id, context)
      return reply.code(204).send()
    }
  )
}
