import { Prisma } from '../../../generated/prisma/client'
import type { PrismaClient } from '../../../generated/prisma/client'
import { fail } from '../../shared/errors/app-error'
import { recordAuditInTx } from '../../shared/audit/audit.service'
import type {
  OrderDraft,
  OrderPersistencePort,
  OrderTransitionResult
} from '../../modules/orders/orders.types'

type Db = PrismaClient | Prisma.TransactionClient

export interface OrderRepository extends OrderPersistencePort {
  findById(tenantId: string, establishmentId: string, orderId: string): Promise<{
    id: string
    orderState: string
    preparationState: string
    fulfilmentState: string
    paymentState: string
    totalCents: number
  } | null>
  findByIdempotencyKey(tenantId: string, establishmentId: string, key: string): Promise<{ id: string } | null>
  applyTransition(tenantId: string, establishmentId: string, orderId: string, transition: OrderTransitionResult): Promise<void>
}

function toOrderState(value: string) {
  return value as 'DRAFT' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED'
}
function toPrepState(value: string) {
  return value as 'TO_PREPARE' | 'PREPARING' | 'PARTIALLY_READY' | 'READY'
}
function toFulfilState(value: string) {
  return value as 'TO_HAND_OVER' | 'HANDED_OVER' | 'TO_ASSIGN' | 'EN_ROUTE' | 'DELIVERED' | 'INCIDENT'
}
function toPaymentState(value: string) {
  return value as 'UNPAID' | 'PARTIALLY_PAID' | 'PAID' | 'PARTIALLY_REFUNDED' | 'REFUNDED'
}
function toDimension(value: string) {
  return value as 'ORDER' | 'PREPARATION' | 'FULFILMENT' | 'PAYMENT'
}

export function createPrismaOrderRepository(db: Db): OrderRepository {
  return {
    async findById(tenantId, establishmentId, orderId) {
      const row = await db.order.findFirst({
        where: { id: orderId, tenantId, establishmentId },
        select: { id: true, orderState: true, preparationState: true, fulfilmentState: true, paymentState: true, totalCents: true }
      })
      return row ?? null
    },

    async findByIdempotencyKey(tenantId, establishmentId, key) {
      const row = await db.order.findFirst({
        where: { tenantId, establishmentId, idempotencyKey: key },
        select: { id: true }
      })
      return row ?? null
    },

    async create(draft: OrderDraft) {
      for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
          return await (db as unknown as { $transaction: <T>(fn: (tx: Db) => Promise<T>) => Promise<T> }).$transaction(async (tx) => {
            const existing = await tx.order.findFirst({
              where: { tenantId: draft.tenantId, establishmentId: draft.establishmentId, idempotencyKey: draft.idempotencyKey },
              select: { id: true }
            })
            if (existing) return existing

            const establishment = await tx.establishment.findFirst({
              where: { id: draft.establishmentId, tenantId: draft.tenantId },
              select: { id: true }
            })
            if (!establishment) throw fail.tenantMismatch()

            const productIds = [...new Set(draft.lines.map((line) => line.productId).filter((value): value is string => value !== null))]
            if (productIds.length > 0) {
              const count = await tx.product.count({
                where: { tenantId: draft.tenantId, establishmentId: draft.establishmentId, id: { in: productIds } }
              })
              if (count !== productIds.length) throw fail.tenantMismatch()
            }

            const last = await tx.order.findFirst({
              where: { tenantId: draft.tenantId, establishmentId: draft.establishmentId },
              orderBy: { number: 'desc' },
              select: { number: true }
            })
            const number = (last?.number ?? 0) + 1

            const order = await tx.order.create({
              data: {
                tenantId: draft.tenantId,
                establishmentId: draft.establishmentId,
                createdByUserId: draft.createdByUserId,
                number,
                source: 'INTERNAL',
                idempotencyKey: draft.idempotencyKey,
                channel: draft.channel,
                requestedFor: draft.requestedFor ? new Date(draft.requestedFor) : null,
                notes: draft.notes,
                orderState: toOrderState(draft.states.orderState),
                preparationState: toPrepState(draft.states.preparationState),
                fulfilmentState: toFulfilState(draft.states.fulfilmentState),
                paymentState: toPaymentState(draft.states.paymentState),
                subtotalCents: draft.subtotalCents,
                discountCents: draft.discountCents,
                taxCents: draft.taxCents,
                tipCents: draft.tipCents,
                totalCents: draft.totalCents
              },
              select: { id: true }
            })

            for (const line of draft.lines) {
              const createdLine = await tx.orderItem.create({
                data: {
                  tenantId: draft.tenantId,
                  orderId: order.id,
                  productId: line.productId,
                  productNameSnapshot: line.productNameSnapshot,
                  variantNameSnapshot: line.variantNameSnapshot,
                  unitPriceCents: line.unitPriceCents,
                  quantity: line.quantity,
                  instruction: line.instruction,
                  lineTotalCents: line.lineTotalCents
                },
                select: { id: true }
              })
              if (line.options.length > 0) {
                await tx.orderItemOption.createMany({
                  data: line.options.map((option) => ({
                    tenantId: draft.tenantId,
                    orderItemId: createdLine.id,
                    groupNameSnapshot: option.groupNameSnapshot,
                    optionNameSnapshot: option.optionNameSnapshot,
                    priceDeltaCents: option.priceDeltaCents
                  }))
                })
              }
            }

            await recordAuditInTx(tx, {
              tenantId: draft.tenantId,
              actorId: draft.createdByUserId,
              action: 'ORDER_CREATED',
              entityType: 'Order',
              entityId: order.id,
              after: {
                channel: draft.channel,
                totalCents: draft.totalCents,
                states: draft.states
              }
            })

            return { id: order.id }
          })
        } catch (error) {
          if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
            const existing = await db.order.findFirst({
              where: { tenantId: draft.tenantId, establishmentId: draft.establishmentId, idempotencyKey: draft.idempotencyKey },
              select: { id: true }
            })
            if (existing) return existing
            // collision de numéro probable : retry
            if (attempt < 2) continue
            throw fail.conflict('Conflit de création de commande')
          }
          throw error
        }
      }
      throw fail.conflict('Conflit de création de commande')
    },

    async applyTransition(tenantId, establishmentId, orderId, transition) {
      await (db as unknown as { $transaction: <T>(fn: (tx: Db) => Promise<T>) => Promise<T> }).$transaction(async (tx) => {
        const order = await tx.order.findFirst({
          where: { id: orderId, tenantId, establishmentId },
          select: { id: true, orderState: true, preparationState: true, fulfilmentState: true }
        })
        if (!order) throw fail.notFound('Commande introuvable')

        const where: Record<string, unknown> = { id: orderId, tenantId, establishmentId }
        const data: Record<string, unknown> = {}
        if (transition.history.dimension === 'ORDER') {
          where.orderState = toOrderState(String(transition.history.fromState))
          data.orderState = toOrderState(transition.next.orderState)
        }
        if (transition.history.dimension === 'PREPARATION') {
          where.preparationState = toPrepState(String(transition.history.fromState))
          data.preparationState = toPrepState(transition.next.preparationState)
        }
        if (transition.history.dimension === 'FULFILMENT') {
          where.fulfilmentState = toFulfilState(String(transition.history.fromState))
          data.fulfilmentState = toFulfilState(transition.next.fulfilmentState)
        }

        const result = await tx.order.updateMany({ where, data })
        if (result.count === 0) throw fail.conflict("Transition refusée: l'état actuel a changé")
        await tx.orderStatusHistory.create({
          data: {
            tenantId,
            orderId,
            dimension: toDimension(transition.history.dimension),
            fromState: transition.history.fromState,
            toState: transition.history.toState,
            reason: transition.history.reason,
            actorId: transition.history.actorId,
            createdAt: transition.history.createdAt
          }
        })
        await recordAuditInTx(tx, {
          tenantId,
          actorId: transition.history.actorId,
          action: 'ORDER_TRANSITION',
          entityType: 'Order',
          entityId: orderId,
          before: { dimension: transition.history.dimension, state: transition.history.fromState },
          after: {
            dimension: transition.history.dimension,
            state: transition.history.toState,
            reason: transition.history.reason
          }
        })
      })
    }
  }
}
