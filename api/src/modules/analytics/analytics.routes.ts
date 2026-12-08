import type { FastifyInstance } from 'fastify'
import { authenticate, requirePermissionFor } from '../../shared/authorization/authenticate'
import { requireTenant } from '../../shared/authorization/context'
import { fail } from '../../shared/errors/app-error'
import { parseOrThrow } from '../../shared/validation/schemas'
import { serviceJournalQuerySchema } from './analytics.schema'
import type { AnalyticsContext, ServiceJournal } from './analytics.types'

export interface AnalyticsRoutesDependencies {
  buildServiceJournal(day: string, context: AnalyticsContext): Promise<ServiceJournal>
}

export async function analyticsRoutes(
  app: FastifyInstance,
  deps: AnalyticsRoutesDependencies
): Promise<void> {
  app.get(
    '/analytics/service-journal',
    { preHandler: [authenticate, requirePermissionFor('analytics:read')] },
    async (request, reply) => {
      const context = requireTenant(request)
      if (context.establishmentId === null) {
        throw fail.validation('Établissement actif requis pour le journal de service')
      }
      const { day } = parseOrThrow(serviceJournalQuerySchema, request.query)
      const journal = await deps.buildServiceJournal(day, {
        tenantId: context.tenantId,
        establishmentId: context.establishmentId,
        userId: context.userId
      })
      return reply.code(200).send(journal)
    }
  )
}
