import type { FastifyInstance } from 'fastify'
import { authenticate, requirePermissionFor } from '../../shared/authorization/authenticate'
import { requireTenant, type TenantContext } from '../../shared/authorization/context'
import { fail } from '../../shared/errors/app-error'
import { idParamSchema, parseOrThrow } from '../../shared/validation/schemas'
import {
  createReservationSchema,
  createTableSchema,
  createZoneSchema,
  publicReservationParamsSchema,
  publicReservationSchema,
  reservationAssignmentSchema,
  reservationTransitionSchema
} from './reservations.schema'
import type {
  CreateReservationInput,
  CreateTableInput,
  CreateZoneInput,
  ReservationTransitionInput
} from './reservations.types'

export interface ReservationRoutesDependencies {
  createReservation(
    input: CreateReservationInput,
    context: TenantContext
  ): Promise<{ id: string }>
  assignTable(
    reservationId: string,
    tableId: string,
    context: TenantContext
  ): Promise<void>
  transitionReservation(
    reservationId: string,
    input: ReservationTransitionInput,
    context: TenantContext
  ): Promise<void>
  createZone(input: CreateZoneInput, context: TenantContext): Promise<{ id: string }>
  createTable(input: CreateTableInput, context: TenantContext): Promise<{ id: string }>
  resolvePublicEstablishment(
    slug: string
  ): Promise<{ tenantId: string; establishmentId: string } | null>
  createPublicReservation(
    input: CreateReservationInput,
    context: { tenantId: string; establishmentId: string },
    meta: { ip: string }
  ): Promise<{
    id: string
    reservedAt: string
    durationMinutes: number
    covers: number
    state: string
  }>
}

function requireEstablishment(context: TenantContext): TenantContext {
  if (context.establishmentId === null) {
    throw fail.validation('Établissement actif requis pour les réservations')
  }
  return context
}

export async function reservationRoutes(
  app: FastifyInstance,
  deps: ReservationRoutesDependencies
): Promise<void> {
  app.post(
    '/reservations',
    { preHandler: [authenticate, requirePermissionFor('reservations:manage')] },
    async (request, reply) => {
      const context = requireEstablishment(requireTenant(request))
      const body = parseOrThrow(createReservationSchema, request.body)
      const result = await deps.createReservation(body, context)
      return reply.code(201).send(result)
    }
  )

  app.post(
    '/reservations/:id/assignment',
    { preHandler: [authenticate, requirePermissionFor('reservations:manage')] },
    async (request, reply) => {
      const context = requireEstablishment(requireTenant(request))
      const { id } = parseOrThrow(idParamSchema, request.params)
      const { tableId } = parseOrThrow(reservationAssignmentSchema, request.body)
      await deps.assignTable(id, tableId, context)
      return reply.code(204).send()
    }
  )

  app.post(
    '/reservations/:id/transitions',
    { preHandler: [authenticate, requirePermissionFor('reservations:manage')] },
    async (request, reply) => {
      const context = requireEstablishment(requireTenant(request))
      const { id } = parseOrThrow(idParamSchema, request.params)
      const body = parseOrThrow(reservationTransitionSchema, request.body)
      await deps.transitionReservation(id, body, context)
      return reply.code(204).send()
    }
  )

  // Réservation publique depuis le site du restaurant : aucun jeton, aucun compte.
  app.post('/site/public/:slug/reservations', async (request, reply) => {
    const { slug } = parseOrThrow(publicReservationParamsSchema, request.params)
    const body = parseOrThrow(publicReservationSchema, request.body)
    if (body.company !== undefined && body.company.trim().length > 0) {
      throw fail.validation('Demande invalide')
    }
    const establishment = await deps.resolvePublicEstablishment(slug)
    if (!establishment) {
      throw fail.notFound('Restaurant introuvable')
    }
    const created = await deps.createPublicReservation(
      {
        clientName: body.clientName,
        phone: body.phone,
        reservedAt: body.reservedAt,
        durationMinutes: body.durationMinutes,
        covers: body.covers,
        preferences: body.preferences,
        notes: body.notes,
        idempotencyKey: body.idempotencyKey
      },
      establishment,
      { ip: request.ip }
    )
    return reply.code(201).send(created)
  })

  app.post(
    '/zones',
    { preHandler: [authenticate, requirePermissionFor('reservations:manage')] },
    async (request, reply) => {
      const context = requireEstablishment(requireTenant(request))
      const body = parseOrThrow(createZoneSchema, request.body)
      const result = await deps.createZone(body, context)
      return reply.code(201).send(result)
    }
  )

  app.post(
    '/tables',
    { preHandler: [authenticate, requirePermissionFor('reservations:manage')] },
    async (request, reply) => {
      const context = requireEstablishment(requireTenant(request))
      const body = parseOrThrow(createTableSchema, request.body)
      const result = await deps.createTable(body, context)
      return reply.code(201).send(result)
    }
  )
}
