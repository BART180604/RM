import type { FastifyInstance } from 'fastify'
import { authenticate, requirePermissionFor } from '../../shared/authorization/authenticate'
import { requireTenant, type TenantContext } from '../../shared/authorization/context'
import { parseOrThrow } from '../../shared/validation/schemas'
import { physicalCountSchema, stockMovementSchema } from './inventory.schema'
import type { PhysicalCountInput, StockMovementInput } from './inventory.types'

export interface InventoryRoutesDependencies {
  recordMovement(
    input: StockMovementInput,
    context: TenantContext
  ): Promise<{ id: string }>
  recordPhysicalCount(
    input: PhysicalCountInput,
    context: TenantContext
  ): Promise<{ movementId: string | null }>
}

export async function inventoryRoutes(
  app: FastifyInstance,
  deps: InventoryRoutesDependencies
): Promise<void> {
  app.post(
    '/inventory/movements',
    { preHandler: [authenticate, requirePermissionFor('inventory:adjust')] },
    async (request, reply) => {
      const context = requireTenant(request)
      const body = parseOrThrow(stockMovementSchema, request.body)
      const result = await deps.recordMovement(body, context)
      return reply.code(201).send(result)
    }
  )

  app.post(
    '/inventory/physical-counts',
    { preHandler: [authenticate, requirePermissionFor('inventory:adjust')] },
    async (request) => {
      const context = requireTenant(request)
      const body = parseOrThrow(physicalCountSchema, request.body)
      return deps.recordPhysicalCount(body, context)
    }
  )
}
