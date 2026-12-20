import type { FastifyInstance } from 'fastify'
import { authenticate, requirePermissionFor } from '../../shared/authorization/authenticate'
import { requireTenant, type TenantContext } from '../../shared/authorization/context'
import { idParamSchema, parseOrThrow } from '../../shared/validation/schemas'
import { closeCashSessionSchema, openCashSessionSchema } from './cash.schema'
import type {
  CashSessionRecord,
  CloseCashSessionInput,
  OpenCashSessionInput
} from './cash.types'

export interface CashRoutesDependencies {
  listSessions(context: TenantContext): Promise<CashSessionRecord[]>
  openSession(input: OpenCashSessionInput, context: TenantContext): Promise<{ id: string }>
  closeSession(
    sessionId: string,
    input: CloseCashSessionInput,
    context: TenantContext
  ): Promise<void>
}

export async function cashRoutes(
  app: FastifyInstance,
  deps: CashRoutesDependencies
): Promise<void> {
  app.get(
    '/cash/sessions',
    { preHandler: [authenticate, requirePermissionFor('cash:read')] },
    async (request) => {
      const context = requireTenant(request)
      return deps.listSessions(context)
    }
  )

  app.post(
    '/cash/sessions',
    { preHandler: [authenticate, requirePermissionFor('cash:open')] },
    async (request, reply) => {
      const context = requireTenant(request)
      const body = parseOrThrow(openCashSessionSchema, request.body)
      const result = await deps.openSession(body, context)
      return reply.code(201).send(result)
    }
  )

  app.post(
    '/cash/sessions/:id/closure',
    { preHandler: [authenticate, requirePermissionFor('cash:close')] },
    async (request, reply) => {
      const context = requireTenant(request)
      const { id } = parseOrThrow(idParamSchema, request.params)
      const body = parseOrThrow(closeCashSessionSchema, request.body)
      await deps.closeSession(id, body, context)
      return reply.code(204).send()
    }
  )
}
