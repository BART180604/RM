import type { FastifyInstance } from 'fastify'
import { authenticate, requirePermissionFor } from '../../shared/authorization/authenticate'
import { requireTenant, type TenantContext } from '../../shared/authorization/context'
import { idParamSchema, parseOrThrow } from '../../shared/validation/schemas'
import {
  createProductionPlanSchema,
  declareWasteSchema,
  productionPlanConfirmationSchema,
  recordProductionBatchSchema
} from './production.schema'
import type {
  CreateProductionPlanInput,
  DeclareWasteInput,
  RecordProductionBatchInput
} from './production.types'

export interface ProductionRoutesDependencies {
  createPlan(
    input: CreateProductionPlanInput,
    context: TenantContext
  ): Promise<{ id: string }>
  confirmPlan(
    planId: string,
    input: { targetQuantity: number },
    context: TenantContext
  ): Promise<void>
  recordBatch(
    input: RecordProductionBatchInput,
    context: TenantContext
  ): Promise<{ id: string }>
  declareWaste(
    input: DeclareWasteInput,
    context: TenantContext
  ): Promise<{ id: string }>
}

export async function productionRoutes(
  app: FastifyInstance,
  deps: ProductionRoutesDependencies
): Promise<void> {
  app.post(
    '/production/plans',
    { preHandler: [authenticate, requirePermissionFor('production:plan')] },
    async (request, reply) => {
      const context = requireTenant(request)
      const body = parseOrThrow(createProductionPlanSchema, request.body)
      const result = await deps.createPlan(body, context)
      return reply.code(201).send(result)
    }
  )

  app.post(
    '/production/plans/:id/confirmation',
    { preHandler: [authenticate, requirePermissionFor('production:confirm')] },
    async (request, reply) => {
      const context = requireTenant(request)
      const { id } = parseOrThrow(idParamSchema, request.params)
      const body = parseOrThrow(productionPlanConfirmationSchema, request.body)
      await deps.confirmPlan(id, body, context)
      return reply.code(204).send()
    }
  )

  app.post(
    '/production/batches',
    { preHandler: [authenticate, requirePermissionFor('production:confirm')] },
    async (request, reply) => {
      const context = requireTenant(request)
      const body = parseOrThrow(recordProductionBatchSchema, request.body)
      const result = await deps.recordBatch(body, context)
      return reply.code(201).send(result)
    }
  )

  app.post(
    '/production/waste',
    { preHandler: [authenticate, requirePermissionFor('waste:declare')] },
    async (request, reply) => {
      const context = requireTenant(request)
      const body = parseOrThrow(declareWasteSchema, request.body)
      const result = await deps.declareWaste(body, context)
      return reply.code(201).send(result)
    }
  )
}
