import { Prisma, type PrismaClient } from '../../../generated/prisma/client'
import { fail } from '../../shared/errors/app-error'
import { recordAuditInTx } from '../../shared/audit/audit.service'
import type {
  AssignCourierResult,
  DeliveryDraft,
  DeliveryPersistencePort,
  DeliveryState,
  DeliveryStateRecord,
  DeliveryTransitionResult
} from '../../modules/deliveries/deliveries.types'

type Db = PrismaClient | Prisma.TransactionClient
type FulfilmentState = 'TO_HAND_OVER' | 'TO_ASSIGN' | 'EN_ROUTE' | 'DELIVERED' | 'INCIDENT'

export interface DeliveryRepository extends DeliveryPersistencePort {
  findDelivery(
    tenantId: string,
    establishmentId: string,
    deliveryId: string
  ): Promise<DeliveryStateRecord | null>
}

function toState(value: string): DeliveryState {
  return value as DeliveryState
}

function toFulfilment(value: string): FulfilmentState {
  return value as FulfilmentState
}

/** Les états livraison et exécution sont distincts : ASSIGNED reste TO_ASSIGN côté commande. */
function toOrderFulfilment(state: DeliveryState): FulfilmentState {
  switch (state) {
    case 'TO_ASSIGN':
    case 'ASSIGNED':
      return 'TO_ASSIGN'
    case 'EN_ROUTE':
      return 'EN_ROUTE'
    case 'DELIVERED':
      return 'DELIVERED'
    case 'INCIDENT':
      return 'INCIDENT'
  }
}

async function lockDelivery(
  tx: Db,
  tenantId: string,
  establishmentId: string,
  deliveryId: string
): Promise<void> {
  await tx.$queryRaw`SELECT id FROM "Delivery" WHERE id = ${deliveryId} AND "tenantId" = ${tenantId} AND "establishmentId" = ${establishmentId} FOR UPDATE`
}

/**
 * La livraison est la source de la dimension exécution de la commande. Les
 * autres dimensions ne sont jamais touchées ici.
 */
async function setOrderFulfilment(
  tx: Db,
  tenantId: string,
  establishmentId: string,
  orderId: string,
  from: FulfilmentState,
  to: FulfilmentState,
  reason: string | null,
  actorId: string,
  createdAt: Date
): Promise<void> {
  if (from === to) return
  const updated = await tx.order.updateMany({
    where: { id: orderId, tenantId, establishmentId, fulfilmentState: from },
    data: { fulfilmentState: to }
  })
  if (updated.count === 0) {
    throw fail.conflict("L'état d'exécution de la commande a changé")
  }
  await tx.orderStatusHistory.create({
    data: {
      tenantId,
      orderId,
      dimension: 'FULFILMENT',
      fromState: from,
      toState: to,
      reason,
      actorId,
      createdAt
    }
  })
}

export function createPrismaDeliveryRepository(db: Db): DeliveryRepository {
  const transact = <T>(fn: (tx: Db) => Promise<T>): Promise<T> =>
    (db as unknown as { $transaction: <T>(fn: (tx: Db) => Promise<T>) => Promise<T> }).$transaction(fn)

  return {
    async findDelivery(tenantId, establishmentId, deliveryId) {
      const delivery = await db.delivery.findFirst({
        where: { id: deliveryId, tenantId, establishmentId },
        select: {
          id: true,
          orderId: true,
          state: true,
          windowStart: true,
          windowEnd: true,
          assignments: {
            where: { releasedAt: null },
            orderBy: { assignedAt: 'desc' },
            take: 1,
            select: { userId: true }
          }
        }
      })
      if (!delivery) return null
      return {
        id: delivery.id,
        orderId: delivery.orderId,
        state: toState(String(delivery.state)),
        courierId: delivery.assignments[0]?.userId ?? null,
        windowStart: delivery.windowStart,
        windowEnd: delivery.windowEnd
      }
    },

    async create(draft) {
      try {
        return await transact(async (tx) => {
          const existing = await tx.delivery.findFirst({
            where: { tenantId: draft.tenantId, idempotencyKey: draft.idempotencyKey },
            select: { id: true }
          })
          if (existing) return existing

          const order = await tx.order.findFirst({
            where: {
              id: draft.orderId,
              tenantId: draft.tenantId,
              establishmentId: draft.establishmentId
            },
            select: { id: true, fulfilmentState: true }
          })
          if (!order) throw fail.tenantMismatch()
          const from = toFulfilment(String(order.fulfilmentState))
          if (from !== 'TO_HAND_OVER' && from !== 'TO_ASSIGN') {
            throw fail.transition("Cette commande n'attend plus de livraison")
          }

          const delivery = await tx.delivery.create({
            data: {
              tenantId: draft.tenantId,
              establishmentId: draft.establishmentId,
              orderId: draft.orderId,
              state: 'TO_ASSIGN',
              windowStart: draft.windowStart,
              windowEnd: draft.windowEnd,
              proofType: null,
              proofValue: null,
              deliveredAt: null,
              feeCents: draft.feeCents,
              createdById: draft.createdByUserId,
              idempotencyKey: draft.idempotencyKey,
              createdAt: draft.createdAt
            },
            select: { id: true }
          })

          await tx.deliveryStop.create({
            data: {
              tenantId: draft.tenantId,
              deliveryId: delivery.id,
              sequence: 1,
              destination: draft.destination,
              phone: draft.phone,
              landmarks: draft.landmarks,
              instructions: draft.instructions
            },
            select: { id: true }
          })

          await setOrderFulfilment(
            tx,
            draft.tenantId,
            draft.establishmentId,
            draft.orderId,
            from,
            'TO_ASSIGN',
            'Livraison créée',
            draft.createdByUserId,
            draft.createdAt
          )
          await recordAuditInTx(tx, {
            tenantId: draft.tenantId,
            actorId: draft.createdByUserId,
            action: 'DELIVERY_CREATED',
            entityType: 'Delivery',
            entityId: delivery.id,
            after: {
              orderId: draft.orderId,
              feeCents: draft.feeCents,
              windowStart: draft.windowStart?.toISOString() ?? null,
              windowEnd: draft.windowEnd?.toISOString() ?? null
            }
          })
          return { id: delivery.id }
        })
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          const existing = await db.delivery.findFirst({
            where: { tenantId: draft.tenantId, idempotencyKey: draft.idempotencyKey },
            select: { id: true }
          })
          if (existing) return existing
          throw fail.conflict('Une livraison existe déjà pour cette commande')
        }
        throw error
      }
    },

    async assignCourier(tenantId, establishmentId, deliveryId, result) {
      await transact(async (tx) => {
        await lockDelivery(tx, tenantId, establishmentId, deliveryId)
        const delivery = await tx.delivery.findFirst({
          where: { id: deliveryId, tenantId, establishmentId },
          select: { id: true, orderId: true, state: true }
        })
        if (!delivery) throw fail.tenantMismatch()
        const from = toState(String(delivery.state))
        if (from !== 'TO_ASSIGN' && from !== 'ASSIGNED' && from !== 'INCIDENT') {
          throw fail.transition("Un coursier ne peut plus être affecté à cette livraison")
        }

        const courier = await tx.membership.findFirst({
          where: { tenantId, userId: result.courierId, status: 'ACTIVE' },
          select: { id: true }
        })
        if (!courier) throw fail.tenantMismatch()

        await tx.courierAssignment.updateMany({
          where: { tenantId, deliveryId, releasedAt: null },
          data: { releasedAt: result.assignedAt }
        })
        await tx.courierAssignment.create({
          data: {
            tenantId,
            deliveryId,
            userId: result.courierId,
            assignedAt: result.assignedAt
          },
          select: { id: true }
        })
        await tx.deliveryEvent.create({
          data: {
            tenantId,
            deliveryId,
            type: 'PICKED_UP',
            note: null,
            actorId: result.assignedByUserId,
            createdAt: result.assignedAt
          },
          select: { id: true }
        })
        await tx.delivery.updateMany({
          where: { id: deliveryId, tenantId, establishmentId },
          data: { state: 'ASSIGNED' }
        })
        await setOrderFulfilment(
          tx,
          tenantId,
          establishmentId,
          delivery.orderId,
          toOrderFulfilment(from),
          toOrderFulfilment('ASSIGNED'),
          'Coursier affecté',
          result.assignedByUserId,
          result.assignedAt
        )
        await recordAuditInTx(tx, {
          tenantId,
          actorId: result.assignedByUserId,
          action: 'DELIVERY_COURIER_ASSIGNED',
          entityType: 'Delivery',
          entityId: deliveryId,
          after: { courierId: result.courierId, assignedAt: result.assignedAt.toISOString() }
        })
      })
    },

    async appendTransition(tenantId, establishmentId, deliveryId, result, actorId) {
      await transact(async (tx) => {
        await lockDelivery(tx, tenantId, establishmentId, deliveryId)
        const delivery = await tx.delivery.findFirst({
          where: { id: deliveryId, tenantId, establishmentId },
          select: { id: true, orderId: true, state: true }
        })
        if (!delivery) throw fail.tenantMismatch()
        const from = toState(String(delivery.state))
        const data: Record<string, unknown> = {
          state: result.state,
          deliveredAt: result.deliveredAt
        }
        if (result.proof !== null) {
          data.proofType = result.proof.type
          data.proofValue = result.proof.value
        }
        const updated = await tx.delivery.updateMany({
          where: { id: deliveryId, tenantId, establishmentId, state: from },
          data
        })
        if (updated.count === 0) throw fail.conflict("L'état de la livraison a changé")

        if (result.event !== null) {
          await tx.deliveryEvent.create({
            data: {
              tenantId,
              deliveryId,
              type: result.event.type,
              note: result.event.note,
              actorId: result.event.actorId,
              createdAt: result.event.createdAt
            },
            select: { id: true }
          })
        }
        await setOrderFulfilment(
          tx,
          tenantId,
          establishmentId,
          delivery.orderId,
          toOrderFulfilment(from),
          toOrderFulfilment(result.state),
          result.event?.note ?? null,
          actorId,
          result.event?.createdAt ?? new Date()
        )
        await recordAuditInTx(tx, {
          tenantId,
          actorId,
          action: 'DELIVERY_TRANSITION',
          entityType: 'Delivery',
          entityId: deliveryId,
          before: { state: from },
          after: {
            state: result.state,
            proofType: result.proof?.type ?? null,
            deliveredAt: result.deliveredAt?.toISOString() ?? null
          }
        })
      })
    }
  }
}
