import { Prisma, type PrismaClient } from '../../../generated/prisma/client'
import { fail } from '../../shared/errors/app-error'
import { recordAuditInTx } from '../../shared/audit/audit.service'
import {
  ACTIVE_RESERVATION_STATES,
  MAX_RESERVATION_DURATION_MINUTES,
  type DiningTableRecord,
  type ReservationAssignment,
  type ReservationDraft,
  type ReservationPersistencePort,
  type ReservationRecord,
  type ReservationState,
  type ReservationTransition,
  type TableDraft,
  type TableSlot,
  type ZoneDraft,
  type ZoneRecord
} from '../../modules/reservations/reservations.types'

type Db = PrismaClient | Prisma.TransactionClient

export interface ReservationRepository extends ReservationPersistencePort {
  findReservation(
    tenantId: string,
    establishmentId: string,
    reservationId: string
  ): Promise<ReservationRecord | null>
  listActiveReservations(
    tenantId: string,
    establishmentId: string,
    slot: TableSlot
  ): Promise<ReservationRecord[]>
  listTables(tenantId: string, establishmentId: string): Promise<DiningTableRecord[]>
  listZones(tenantId: string, establishmentId: string): Promise<ZoneRecord[]>
}

function toState(value: string): ReservationState {
  return value as ReservationState
}

async function lockReservation(
  tx: Db,
  tenantId: string,
  establishmentId: string,
  reservationId: string
): Promise<void> {
  await tx.$queryRaw`SELECT id FROM "Reservation" WHERE id = ${reservationId} AND "tenantId" = ${tenantId} AND "establishmentId" = ${establishmentId} FOR UPDATE`
}

export function createPrismaReservationRepository(db: Db): ReservationRepository {
  const transact = <T>(fn: (tx: Db) => Promise<T>): Promise<T> =>
    (db as unknown as { $transaction: <T>(fn: (tx: Db) => Promise<T>) => Promise<T> }).$transaction(fn)

  return {
    async findReservation(tenantId, establishmentId, reservationId) {
      const reservation = await db.reservation.findFirst({
        where: { id: reservationId, tenantId, establishmentId },
        select: {
          id: true,
          status: true,
          covers: true,
          reservedAt: true,
          durationMinutes: true,
          tableId: true
        }
      })
      if (!reservation) return null
      return {
        id: reservation.id,
        state: toState(String(reservation.status)),
        covers: reservation.covers,
        reservedAt: reservation.reservedAt,
        durationMinutes: reservation.durationMinutes,
        tableId: reservation.tableId
      }
    },

    async listActiveReservations(tenantId, establishmentId, slot) {
      // Marge maximale d'une réservation pour ne manquer aucun chevauchement.
      const earliest = new Date(
        slot.reservedAt.getTime() - MAX_RESERVATION_DURATION_MINUTES * 60_000
      )
      const latest = new Date(slot.reservedAt.getTime() + slot.durationMinutes * 60_000)
      const rows = await db.reservation.findMany({
        where: {
          tenantId,
          establishmentId,
          status: { in: ACTIVE_RESERVATION_STATES as unknown as ReservationState[] },
          tableId: { not: null },
          reservedAt: { gte: earliest, lte: latest }
        },
        select: {
          id: true,
          status: true,
          covers: true,
          reservedAt: true,
          durationMinutes: true,
          tableId: true
        }
      })
      return rows.map((row) => ({
        id: row.id,
        state: toState(String(row.status)),
        covers: row.covers,
        reservedAt: row.reservedAt,
        durationMinutes: row.durationMinutes,
        tableId: row.tableId
      }))
    },

    async listTables(tenantId, establishmentId) {
      const rows = await db.diningTable.findMany({
        where: { tenantId, establishmentId },
        select: { id: true, number: true, capacity: true, zoneId: true },
        orderBy: { number: 'asc' }
      })
      return rows.map((row) => ({
        id: row.id,
        number: row.number,
        capacity: row.capacity,
        zoneId: row.zoneId
      }))
    },

    async listZones(tenantId, establishmentId) {
      return db.zone.findMany({
        where: { tenantId, establishmentId },
        select: { id: true, name: true },
        orderBy: { name: 'asc' }
      })
    },

    async create(draft) {
      try {
        return await transact(async (tx) => {
          const existing = await tx.reservation.findFirst({
            where: { tenantId: draft.tenantId, idempotencyKey: draft.idempotencyKey },
            select: { id: true }
          })
          if (existing) return existing

          if (draft.customerId !== null) {
            const customer = await tx.customer.findFirst({
              where: { id: draft.customerId, tenantId: draft.tenantId },
              select: { id: true }
            })
            if (!customer) throw fail.tenantMismatch()
          }
          if (draft.zoneId !== null) {
            const zone = await tx.zone.findFirst({
              where: {
                id: draft.zoneId,
                tenantId: draft.tenantId,
                establishmentId: draft.establishmentId
              },
              select: { id: true }
            })
            if (!zone) throw fail.tenantMismatch()
          }

          const reservation = await tx.reservation.create({
            data: {
              tenantId: draft.tenantId,
              establishmentId: draft.establishmentId,
              customerId: draft.customerId,
              clientName: draft.clientName,
              phone: draft.phone,
              reservedAt: draft.reservedAt,
              durationMinutes: draft.durationMinutes,
              covers: draft.covers,
              status: draft.state,
              tableId: draft.tableId,
              zoneId: draft.zoneId,
              preferences: draft.preferences,
              notes: draft.notes,
              createdById: draft.createdByUserId,
              idempotencyKey: draft.idempotencyKey,
              createdAt: draft.createdAt
            },
            select: { id: true }
          })
          await recordAuditInTx(tx, {
            tenantId: draft.tenantId,
            actorId: draft.createdByUserId ?? undefined,
            action: 'RESERVATION_CREATED',
            entityType: 'Reservation',
            entityId: reservation.id,
            after: {
              reservedAt: draft.reservedAt.toISOString(),
              covers: draft.covers,
              zoneId: draft.zoneId,
              state: draft.state
            }
          })
          return { id: reservation.id }
        })
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          const existing = await db.reservation.findFirst({
            where: { tenantId: draft.tenantId, idempotencyKey: draft.idempotencyKey },
            select: { id: true }
          })
          if (existing) return existing
          throw fail.conflict('Une réservation existe déjà avec cette clé')
        }
        throw error
      }
    },

    async assignTable(tenantId, establishmentId, reservationId, assignment) {
      await transact(async (tx) => {
        await lockReservation(tx, tenantId, establishmentId, reservationId)
        const reservation = await tx.reservation.findFirst({
          where: { id: reservationId, tenantId, establishmentId },
          select: { id: true, tableId: true }
        })
        if (!reservation) throw fail.tenantMismatch()
        const table = await tx.diningTable.findFirst({
          where: { id: assignment.tableId, tenantId, establishmentId },
          select: { number: true }
        })
        if (!table) throw fail.tenantMismatch()

        const updated = await tx.reservation.updateMany({
          where: {
            id: reservationId,
            tenantId,
            establishmentId,
            tableId: assignment.previousTableId
          },
          data: { tableId: assignment.tableId }
        })
        if (updated.count === 0) throw fail.conflict("La table de la réservation a changé")

        await tx.reservationEvent.create({
          data: {
            tenantId,
            reservationId,
            type: 'TABLE_ASSIGNED',
            detail:
              assignment.previousTableId === null
                ? `Table ${table.number} attribuée.`
                : `Table ${table.number} attribuée (remplace la table précédente).`,
            actorId: assignment.actorId,
            createdAt: assignment.at
          },
          select: { id: true }
        })
        await recordAuditInTx(tx, {
          tenantId,
          actorId: assignment.actorId,
          action: 'RESERVATION_TABLE_ASSIGNED',
          entityType: 'Reservation',
          entityId: reservationId,
          before: { tableId: assignment.previousTableId },
          after: { tableId: assignment.tableId }
        })
      })
    },

    async transition(tenantId, establishmentId, reservationId, transition) {
      await transact(async (tx) => {
        await lockReservation(tx, tenantId, establishmentId, reservationId)
        const reservation = await tx.reservation.findFirst({
          where: { id: reservationId, tenantId, establishmentId },
          select: { id: true, status: true }
        })
        if (!reservation) throw fail.tenantMismatch()
        if (toState(String(reservation.status)) !== transition.fromState) {
          throw fail.conflict("L'état de la réservation a changé")
        }

        const updated = await tx.reservation.updateMany({
          where: {
            id: reservationId,
            tenantId,
            establishmentId,
            status: transition.fromState
          },
          data: { status: transition.state, reason: transition.reason }
        })
        if (updated.count === 0) throw fail.conflict("L'état de la réservation a changé")

        await tx.reservationEvent.create({
          data: {
            tenantId,
            reservationId,
            type: transition.event.type,
            detail: transition.event.detail,
            fromState: transition.fromState,
            toState: transition.state,
            actorId: transition.event.actorId,
            createdAt: transition.event.at
          },
          select: { id: true }
        })
        await recordAuditInTx(tx, {
          tenantId,
          actorId: transition.actorId,
          action: 'RESERVATION_TRANSITION',
          entityType: 'Reservation',
          entityId: reservationId,
          before: { state: transition.fromState },
          after: { state: transition.state, reason: transition.reason }
        })
      })
    },

    async createZone(draft: ZoneDraft) {
      try {
        const zone = await db.zone.create({
          data: {
            tenantId: draft.tenantId,
            establishmentId: draft.establishmentId,
            name: draft.name,
            createdById: draft.createdByUserId,
            createdAt: draft.createdAt
          },
          select: { id: true }
        })
        return { id: zone.id }
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          throw fail.conflict('Une zone porte déjà ce nom')
        }
        throw error
      }
    },

    async createTable(draft: TableDraft) {
      return transact(async (tx) => {
        if (draft.zoneId !== null) {
          const zone = await tx.zone.findFirst({
            where: {
              id: draft.zoneId,
              tenantId: draft.tenantId,
              establishmentId: draft.establishmentId
            },
            select: { id: true }
          })
          if (!zone) throw fail.tenantMismatch()
        }
        try {
          const table = await tx.diningTable.create({
            data: {
              tenantId: draft.tenantId,
              establishmentId: draft.establishmentId,
              zoneId: draft.zoneId,
              number: draft.number,
              capacity: draft.capacity,
              status: draft.state,
              createdById: draft.createdByUserId,
              createdAt: draft.createdAt
            },
            select: { id: true }
          })
          return { id: table.id }
        } catch (error) {
          if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
            throw fail.conflict('Une table porte déjà ce numéro')
          }
          throw error
        }
      })
    }
  }
}
