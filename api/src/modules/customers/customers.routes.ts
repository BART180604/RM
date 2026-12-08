import type { FastifyInstance } from 'fastify'
import { authenticate, requirePermissionFor } from '../../shared/authorization/authenticate'
import { requireTenant, type TenantContext } from '../../shared/authorization/context'
import { idParamSchema, parseOrThrow } from '../../shared/validation/schemas'
import {
  createCustomerSchema,
  customerAnonymizationSchema,
  customerSearchSchema,
  updateCustomerSchema
} from './customers.schema'
import type {
  CustomerAnonymizationInput,
  CustomerInput,
  CustomerUpdateInput
} from './customers.types'

export interface CustomerRoutesDependencies {
  createCustomer(input: CustomerInput, context: TenantContext): Promise<{ id: string }>
  updateCustomer(
    customerId: string,
    input: CustomerUpdateInput,
    context: TenantContext
  ): Promise<void>
  anonymizeCustomer(
    customerId: string,
    input: CustomerAnonymizationInput,
    context: TenantContext
  ): Promise<void>
  searchCustomers(
    query: { q: string; limit: number },
    context: TenantContext
  ): Promise<unknown>
}

export async function customerRoutes(
  app: FastifyInstance,
  deps: CustomerRoutesDependencies
): Promise<void> {
  app.get(
    '/customers',
    { preHandler: [authenticate, requirePermissionFor('customers:read')] },
    async (request) => {
      const context = requireTenant(request)
      const query = parseOrThrow(customerSearchSchema, request.query)
      return deps.searchCustomers(query, context)
    }
  )

  app.post(
    '/customers',
    { preHandler: [authenticate, requirePermissionFor('customers:manage')] },
    async (request, reply) => {
      const context = requireTenant(request)
      const body = parseOrThrow(createCustomerSchema, request.body)
      const result = await deps.createCustomer(body, context)
      return reply.code(201).send(result)
    }
  )

  app.patch(
    '/customers/:id',
    { preHandler: [authenticate, requirePermissionFor('customers:manage')] },
    async (request, reply) => {
      const context = requireTenant(request)
      const { id } = parseOrThrow(idParamSchema, request.params)
      const body = parseOrThrow(updateCustomerSchema, request.body)
      await deps.updateCustomer(id, body, context)
      return reply.code(204).send()
    }
  )

  app.post(
    '/customers/:id/anonymization',
    { preHandler: [authenticate, requirePermissionFor('customers:manage')] },
    async (request, reply) => {
      const context = requireTenant(request)
      const { id } = parseOrThrow(idParamSchema, request.params)
      const body = parseOrThrow(customerAnonymizationSchema, request.body)
      await deps.anonymizeCustomer(id, body, context)
      return reply.code(204).send()
    }
  )
}
