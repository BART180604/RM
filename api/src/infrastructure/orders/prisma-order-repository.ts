import { Prisma } from '../../../generated/prisma/client'
import type { PrismaClient } from '../../../generated/prisma/client'
import { fail } from '../../shared/errors/app-error'
import { recordAuditInTx } from '../../shared/audit/audit.service'
import type {
  OrderDetail,
  OrderDraft,
  OrderPersistencePort,
  OrderState,
  OrderSummary,
  OrderTransitionResult,
  PublicCatalogProduct,
  PublicOrderTracking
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
  list(
    tenantId: string,
    establishmentId: string,
    filters: { limit: number; orderState?: OrderState }
  ): Promise<OrderSummary[]>
  findDetail(
    tenantId: string,
    establishmentId: string,
    orderId: string
  ): Promise<OrderDetail | null>
  loadPublicProducts(
    tenantId: string,
    establishmentId: string,
    productIds: readonly string[]
  ): Promise<PublicCatalogProduct[]>
  findByTrackingToken(
    tenantId: string,
    establishmentId: string,
    tokenHash: string,
    now: Date
  ): Promise<PublicOrderTracking | null>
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

    async list(tenantId, establishmentId, filters) {
      const rows = await db.order.findMany({
        where: {
          tenantId,
          establishmentId,
          ...(filters.orderState ? { orderState: filters.orderState } : {})
        },
        orderBy: { createdAt: 'desc' },
        take: filters.limit,
        select: {
          id: true,
          number: true,
          channel: true,
          orderState: true,
          preparationState: true,
          fulfilmentState: true,
          paymentState: true,
          totalCents: true,
          createdAt: true,
          customer: { select: { name: true } }
        }
      })
      return rows.map((row) => ({
        id: row.id,
        number: row.number,
        channel: row.channel as OrderSummary['channel'],
        states: {
          orderState: row.orderState as OrderSummary['states']['orderState'],
          preparationState:
            row.preparationState as OrderSummary['states']['preparationState'],
          fulfilmentState: row.fulfilmentState as OrderSummary['states']['fulfilmentState'],
          paymentState: row.paymentState as OrderSummary['states']['paymentState']
        },
        totalCents: row.totalCents,
        createdAt: row.createdAt,
        customerName: row.customer?.name ?? null
      }))
    },

    async findDetail(tenantId, establishmentId, orderId) {
      const row = await db.order.findFirst({
        where: { id: orderId, tenantId, establishmentId },
        select: {
          id: true,
          number: true,
          channel: true,
          orderState: true,
          preparationState: true,
          fulfilmentState: true,
          paymentState: true,
          totalCents: true,
          createdAt: true,
          requestedFor: true,
          notes: true,
          customer: { select: { name: true } },
          items: {
            select: {
              id: true,
              productNameSnapshot: true,
              quantity: true,
              unitPriceCents: true,
              lineTotalCents: true,
              options: {
                select: {
                  groupNameSnapshot: true,
                  optionNameSnapshot: true,
                  priceDeltaCents: true
                }
              }
            }
          }
        }
      })
      if (!row) return null
      return {
        id: row.id,
        number: row.number,
        channel: row.channel as OrderSummary['channel'],
        states: {
          orderState: row.orderState as OrderSummary['states']['orderState'],
          preparationState:
            row.preparationState as OrderSummary['states']['preparationState'],
          fulfilmentState: row.fulfilmentState as OrderSummary['states']['fulfilmentState'],
          paymentState: row.paymentState as OrderSummary['states']['paymentState']
        },
        totalCents: row.totalCents,
        createdAt: row.createdAt,
        customerName: row.customer?.name ?? null,
        requestedFor: row.requestedFor,
        notes: row.notes,
        lines: row.items.map((item) => ({
          id: item.id,
          name: item.productNameSnapshot,
          quantity: item.quantity,
          unitPriceCents: item.unitPriceCents,
          lineTotalCents: item.lineTotalCents,
          options: item.options.map((option) => ({
            groupName: option.groupNameSnapshot,
            optionName: option.optionNameSnapshot,
            priceDeltaCents: option.priceDeltaCents
          }))
        }))
      }
    },

    async loadPublicProducts(tenantId, establishmentId, productIds) {
      if (productIds.length === 0) return []
      const rows = await db.product.findMany({
        where: {
          tenantId,
          establishmentId,
          id: { in: [...productIds] },
          isAvailable: true
        },
        select: {
          id: true,
          name: true,
          priceCents: true,
          modifierGroups: {
            orderBy: { name: 'asc' },
            select: {
              id: true,
              name: true,
              isRequired: true,
              minSelections: true,
              maxSelections: true,
              options: {
                orderBy: { name: 'asc' },
                select: {
                  id: true,
                  name: true,
                  priceDeltaCents: true,
                  isAvailable: true
                }
              }
            }
          }
        }
      })
      return rows.map((row) => ({
        id: row.id,
        name: row.name,
        priceCents: row.priceCents,
        groups: row.modifierGroups
      }))
    },

    async findByTrackingToken(tenantId, establishmentId, tokenHash, now) {
      const order = await db.order.findFirst({
        where: {
          tenantId,
          establishmentId,
          trackingTokenHash: tokenHash,
          trackingExpiresAt: { gt: now }
        },
        select: {
          id: true,
          number: true,
          channel: true,
          orderState: true,
          preparationState: true,
          fulfilmentState: true,
          paymentState: true,
          totalCents: true,
          requestedFor: true,
          createdAt: true,
          items: {
            select: {
              productNameSnapshot: true,
              quantity: true,
              lineTotalCents: true
            }
          }
        }
      })
      if (!order) return null
      return {
        id: order.id,
        number: order.number,
        channel: order.channel as PublicOrderTracking['channel'],
        states: {
          orderState: order.orderState as PublicOrderTracking['states']['orderState'],
          preparationState:
            order.preparationState as PublicOrderTracking['states']['preparationState'],
          fulfilmentState:
            order.fulfilmentState as PublicOrderTracking['states']['fulfilmentState'],
          paymentState: order.paymentState as PublicOrderTracking['states']['paymentState']
        },
        totalCents: order.totalCents,
        requestedFor: order.requestedFor,
        createdAt: order.createdAt,
        lines: order.items.map((item) => ({
          name: item.productNameSnapshot,
          quantity: item.quantity,
          lineTotalCents: item.lineTotalCents
        }))
      }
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

            // Commande publique : le contact client devient une fiche tenant-scopée.
            let customerId: string | null = null
            if (draft.customerPhone) {
              const existingCustomer = await tx.customer.findFirst({
                where: { tenantId: draft.tenantId, phone: draft.customerPhone },
                select: { id: true }
              })
              customerId =
                existingCustomer?.id ??
                (
                  await tx.customer.create({
                    data: {
                      tenantId: draft.tenantId,
                      establishmentId: draft.establishmentId,
                      name: draft.customerName,
                      phone: draft.customerPhone
                    },
                    select: { id: true }
                  })
                ).id
            }

            const order = await tx.order.create({
              data: {
                tenantId: draft.tenantId,
                establishmentId: draft.establishmentId,
                createdByUserId: draft.createdByUserId,
                customerId,
                number,
                source: draft.source ?? 'INTERNAL',
                trackingTokenHash: draft.trackingTokenHash ?? null,
                trackingExpiresAt: draft.trackingExpiresAt ?? null,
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
              actorId: draft.createdByUserId ?? undefined,
              action: 'ORDER_CREATED',
              entityType: 'Order',
              entityId: order.id,
              after: {
                channel: draft.channel,
                source: draft.source ?? 'INTERNAL',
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
