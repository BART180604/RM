import type { FastifyInstance } from 'fastify'
import { authenticate, requirePermissionFor } from '../../shared/authorization/authenticate'
import { requireTenant, type TenantContext } from '../../shared/authorization/context'
import { idParamSchema, parseOrThrow } from '../../shared/validation/schemas'
import {
  categoryClosureSchema,
  createCategorySchema,
  createProductSchema,
  productAvailabilityChangeSchema
} from './catalog.schema'
import type {
  CategoryClosureInput,
  CreateCategoryInput,
  CreateProductInput,
  ProductAvailabilityChangeInput
} from './catalog.types'

export interface CatalogRoutesDependencies {
  createCategory(input: CreateCategoryInput, context: TenantContext): Promise<{ id: string }>
  createProduct(input: CreateProductInput, context: TenantContext): Promise<{ id: string }>
  changeProductAvailability(
    productId: string,
    input: ProductAvailabilityChangeInput,
    context: TenantContext
  ): Promise<void>
  closeCategory(
    categoryId: string,
    input: CategoryClosureInput,
    context: TenantContext
  ): Promise<void>
}

export async function catalogRoutes(
  app: FastifyInstance,
  deps: CatalogRoutesDependencies
): Promise<void> {
  app.post(
    '/catalog/categories',
    { preHandler: [authenticate, requirePermissionFor('catalog:manage')] },
    async (request, reply) => {
      const context = requireTenant(request)
      const body = parseOrThrow(createCategorySchema, request.body)
      const result = await deps.createCategory(body, context)
      return reply.code(201).send(result)
    }
  )

  app.post(
    '/catalog/products',
    { preHandler: [authenticate, requirePermissionFor('catalog:manage')] },
    async (request, reply) => {
      const context = requireTenant(request)
      const body = parseOrThrow(createProductSchema, request.body)
      const result = await deps.createProduct(body, context)
      return reply.code(201).send(result)
    }
  )

  app.post(
    '/catalog/products/:id/availability',
    { preHandler: [authenticate, requirePermissionFor('catalog:manage')] },
    async (request, reply) => {
      const context = requireTenant(request)
      const { id } = parseOrThrow(idParamSchema, request.params)
      const body = parseOrThrow(productAvailabilityChangeSchema, request.body)
      await deps.changeProductAvailability(id, body, context)
      return reply.code(204).send()
    }
  )

  app.post(
    '/catalog/categories/:id/closure',
    { preHandler: [authenticate, requirePermissionFor('catalog:manage')] },
    async (request, reply) => {
      const context = requireTenant(request)
      const { id } = parseOrThrow(idParamSchema, request.params)
      const body = parseOrThrow(categoryClosureSchema, request.body)
      await deps.closeCategory(id, body, context)
      return reply.code(204).send()
    }
  )
}
