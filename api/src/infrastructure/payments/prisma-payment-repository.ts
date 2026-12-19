import { Prisma } from '../../../generated/prisma/client'
import type { PrismaClient } from '../../../generated/prisma/client'
import { fail } from '../../shared/errors/app-error'
import { recordAuditInTx } from '../../shared/audit/audit.service'
import type {
  PaymentCancellation,
  PaymentConfirmation,
  PaymentDraft,
  PaymentPersistencePort,
  PaymentStateRecord,
  RefundConfirmation,
  RefundDraft,
  RefundStateRecord
} from '../../modules/payments/payments.types'

type Db = PrismaClient | Prisma.TransactionClient

export interface PaymentRepository extends PaymentPersistencePort {
  findPaymentById(tenantId: string, paymentId: string): Promise<(PaymentStateRecord & { tenantId: string; orderId: string }) | null>
  findRefundById(tenantId: string, refundId: string): Promise<(RefundStateRecord & { tenantId: string }) | null>
  getOrderPaymentSnapshot(tenantId: string, establishmentId: string, orderId: string): Promise<{ id: string; totalCents: number; confirmedCents: number } | null>
  getPaymentConfirmedAmount(tenantId: string, paymentId: string): Promise<{ payment: PaymentStateRecord & { orderId: string }; alreadyReservedCents: number } | null>
  confirmPayment(tenantId: string, establishmentId: string, paymentId: string, confirmation: PaymentConfirmation): Promise<void>
  cancelPayment(tenantId: string, establishmentId: string, paymentId: string, cancellation: PaymentCancellation): Promise<void>
  confirmRefund(tenantId: string, establishmentId: string, refundId: string, confirmation: RefundConfirmation): Promise<void>
}

function toPaymentStatus(v: string) { return v as 'PENDING' | 'CONFIRMED' | 'FAILED' | 'CANCELLED' }
function toPaymentMethod(v: string) { return v as 'CASH' | 'MOBILE_MONEY' | 'CARD' | 'OTHER' }
function toRefundStatus(v: string) { return v as 'PENDING' | 'CONFIRMED' | 'FAILED' }

function derivePaymentState(confirmedCents: number, refundedCents: number, totalCents: number): 'UNPAID' | 'PARTIALLY_PAID' | 'PAID' | 'PARTIALLY_REFUNDED' | 'REFUNDED' {
  if (refundedCents > 0 && refundedCents >= confirmedCents && confirmedCents >= totalCents) return 'REFUNDED'
  if (refundedCents > 0 && refundedCents >= totalCents) return 'REFUNDED'
  if (refundedCents > 0) return 'PARTIALLY_REFUNDED'
  if (confirmedCents >= totalCents && totalCents > 0) return 'PAID'
  if (confirmedCents > 0) return 'PARTIALLY_PAID'
  return 'UNPAID'
}

async function recomputeOrderPaymentState(tx: Db, tenantId: string, orderId: string): Promise<void> {
  const order = await tx.order.findFirst({ where: { id: orderId, tenantId }, select: { id: true, totalCents: true } })
  if (!order) throw fail.notFound('Commande introuvable')
  const confirmed = await tx.payment.aggregate({
    where: { tenantId, orderId, status: 'CONFIRMED' },
    _sum: { amountCents: true }
  })
  const refunded = await tx.refund.aggregate({
    where: { tenantId, orderId, status: 'CONFIRMED' },
    _sum: { amountCents: true }
  })
  const confirmedCents = confirmed._sum.amountCents ?? 0
  const refundedCents = refunded._sum.amountCents ?? 0
  const state = derivePaymentState(confirmedCents, refundedCents, order.totalCents)
  await tx.order.updateMany({ where: { id: orderId, tenantId }, data: { paymentState: state } })
}

export function createPrismaPaymentRepository(db: Db): PaymentRepository {
  return {
    async findPaymentById(tenantId, paymentId) {
      const row = await db.payment.findFirst({
        where: { id: paymentId, tenantId },
        select: { id: true, tenantId: true, orderId: true, status: true, method: true, amountCents: true, providerReference: true }
      })
      return row ? { ...row, status: toPaymentStatus(row.status), method: toPaymentMethod(row.method) } : null
    },

    async findRefundById(tenantId, refundId) {
      const row = await db.refund.findFirst({
        where: { id: refundId, tenantId },
        select: { id: true, tenantId: true, paymentId: true, orderId: true, status: true, amountCents: true, providerReference: true }
      })
      return row ? { ...row, status: toRefundStatus(row.status) } : null
    },

    async getOrderPaymentSnapshot(tenantId, establishmentId, orderId) {
      const order = await db.order.findFirst({
        where: { id: orderId, tenantId, establishmentId },
        select: { id: true, totalCents: true }
      })
      if (!order) return null
      const confirmed = await db.payment.aggregate({
        where: { tenantId, orderId, status: 'CONFIRMED' },
        _sum: { amountCents: true }
      })
      return { id: order.id, totalCents: order.totalCents, confirmedCents: confirmed._sum.amountCents ?? 0 }
    },

    async getPaymentConfirmedAmount(tenantId, paymentId) {
      const payment = await db.payment.findFirst({
        where: { id: paymentId, tenantId },
        select: { id: true, orderId: true, status: true, method: true, amountCents: true, providerReference: true }
      })
      if (!payment) return null
      const reserved = await db.refund.aggregate({
        where: { tenantId, paymentId, status: { in: ['PENDING', 'CONFIRMED'] } },
        _sum: { amountCents: true }
      })
      return {
        payment: { id: payment.id, orderId: payment.orderId, status: toPaymentStatus(payment.status), method: toPaymentMethod(payment.method), amountCents: payment.amountCents, providerReference: payment.providerReference },
        alreadyReservedCents: reserved._sum.amountCents ?? 0
      }
    },

    async createPayment(draft: PaymentDraft) {
      try {
        return await (db as unknown as { $transaction: <T>(fn: (tx: Db) => Promise<T>) => Promise<T> }).$transaction(async (tx) => {
          const existing = await tx.payment.findFirst({
            where: { tenantId: draft.tenantId, idempotencyKey: draft.idempotencyKey },
            select: { id: true }
          })
          if (existing) return existing

          const order = await tx.order.findFirst({ where: { id: draft.orderId, tenantId: draft.tenantId, establishmentId: draft.establishmentId }, select: { id: true } })
          if (!order) throw fail.tenantMismatch()

          let cashSessionId: string | null = draft.cashSessionId
          if (draft.method === 'CASH') {
            const openSession = await tx.cashSession.findFirst({
              where: { tenantId: draft.tenantId, establishmentId: draft.establishmentId, closedAt: null },
              select: { id: true }
            })
            cashSessionId = openSession?.id ?? null
          }

          const payment = await tx.payment.create({
            data: {
              tenantId: draft.tenantId,
              orderId: draft.orderId,
              cashSessionId,
              method: draft.method,
              amountCents: draft.amountCents,
              status: 'PENDING',
              providerReference: draft.providerReference,
              confirmedAt: null,
              createdById: draft.createdByUserId,
              idempotencyKey: draft.idempotencyKey
            },
            select: { id: true }
          })
          await recordAuditInTx(tx, {
            tenantId: draft.tenantId,
            actorId: draft.createdByUserId,
            action: 'PAYMENT_RECORDED',
            entityType: 'Payment',
            entityId: payment.id,
            after: {
              orderId: draft.orderId,
              method: draft.method,
              amountCents: draft.amountCents,
              status: 'PENDING'
            }
          })
          return { id: payment.id }
        })
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          const existing = await db.payment.findFirst({ where: { tenantId: draft.tenantId, idempotencyKey: draft.idempotencyKey }, select: { id: true } })
          if (existing) return existing
          throw fail.conflict('Conflit de création de paiement')
        }
        throw error
      }
    },

    async createRefund(draft: RefundDraft) {
      try {
        return await (db as unknown as { $transaction: <T>(fn: (tx: Db) => Promise<T>) => Promise<T> }).$transaction(async (tx) => {
          const existing = await tx.refund.findFirst({ where: { tenantId: draft.tenantId, idempotencyKey: draft.idempotencyKey }, select: { id: true } })
          if (existing) return existing

          const payment = await tx.payment.findFirst({ where: { id: draft.paymentId, tenantId: draft.tenantId }, select: { id: true, orderId: true } })
          if (!payment || payment.orderId !== draft.orderId) throw fail.tenantMismatch()

          const refund = await tx.refund.create({
            data: {
              tenantId: draft.tenantId,
              paymentId: draft.paymentId,
              orderId: draft.orderId,
              amountCents: draft.amountCents,
              reason: draft.reason,
              status: 'PENDING',
              providerReference: null,
              createdById: draft.createdByUserId,
              idempotencyKey: draft.idempotencyKey
            },
            select: { id: true }
          })
          await recordAuditInTx(tx, {
            tenantId: draft.tenantId,
            actorId: draft.createdByUserId,
            action: 'REFUND_CREATED',
            entityType: 'Refund',
            entityId: refund.id,
            after: {
              paymentId: draft.paymentId,
              orderId: draft.orderId,
              amountCents: draft.amountCents,
              status: 'PENDING'
            }
          })
          return { id: refund.id }
        })
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          const existing = await db.refund.findFirst({ where: { tenantId: draft.tenantId, idempotencyKey: draft.idempotencyKey }, select: { id: true } })
          if (existing) return existing
          throw fail.conflict('Conflit de création de remboursement')
        }
        throw error
      }
    },

    async confirmPayment(tenantId, establishmentId, paymentId, confirmation) {
      await (db as unknown as { $transaction: <T>(fn: (tx: Db) => Promise<T>) => Promise<T> }).$transaction(async (tx) => {
        const payment = await tx.payment.findFirst({ where: { id: paymentId, tenantId }, select: { id: true, orderId: true, status: true, amountCents: true } })
        if (!payment) throw fail.notFound('Paiement introuvable')
        const order = await tx.order.findFirst({ where: { id: payment.orderId, tenantId, establishmentId }, select: { id: true, totalCents: true } })
        if (!order) throw fail.tenantMismatch()
        // verrouille la commande pour éviter un dépassement concurrent
        await tx.$queryRaw`SELECT id FROM "Order" WHERE id = ${payment.orderId} AND "tenantId" = ${tenantId} FOR UPDATE`
        const confirmed = await tx.payment.aggregate({ where: { tenantId, orderId: payment.orderId, status: 'CONFIRMED' }, _sum: { amountCents: true } })
        const confirmedCents = confirmed._sum.amountCents ?? 0
        if (confirmedCents + payment.amountCents > order.totalCents) throw fail.validation('Les paiements dépassent le total dû')
        const result = await tx.payment.updateMany({
          where: { id: paymentId, tenantId, status: 'PENDING' },
          data: { status: 'CONFIRMED', providerReference: confirmation.providerReference, confirmedAt: confirmation.confirmedAt }
        })
        if (result.count === 0) throw fail.transition('Seul un paiement en attente peut être confirmé')
        await recomputeOrderPaymentState(tx, tenantId, payment.orderId)
        await recordAuditInTx(tx, {
          tenantId,
          actorId: confirmation.confirmedByUserId,
          action: 'PAYMENT_CONFIRMED',
          entityType: 'Payment',
          entityId: paymentId,
          before: { status: 'PENDING' },
          after: {
            status: 'CONFIRMED',
            amountCents: payment.amountCents,
            providerReference: confirmation.providerReference
          }
        })
      })
    },

    async cancelPayment(tenantId, establishmentId, paymentId, cancellation) {
      await (db as unknown as { $transaction: <T>(fn: (tx: Db) => Promise<T>) => Promise<T> }).$transaction(async (tx) => {
        const payment = await tx.payment.findFirst({ where: { id: paymentId, tenantId }, select: { id: true, orderId: true } })
        if (!payment) throw fail.notFound('Paiement introuvable')
        const order = await tx.order.findFirst({ where: { id: payment.orderId, tenantId, establishmentId }, select: { id: true } })
        if (!order) throw fail.tenantMismatch()
        const result = await tx.payment.updateMany({ where: { id: paymentId, tenantId, status: 'PENDING' }, data: { status: 'CANCELLED' } })
        if (result.count === 0) throw fail.transition('Seul un paiement en attente peut être annulé')
        // pas de changement de paymentState car seul PENDING annulé
        await recordAuditInTx(tx, {
          tenantId,
          actorId: cancellation.cancelledByUserId,
          action: 'PAYMENT_CANCELLED',
          entityType: 'Payment',
          entityId: paymentId,
          before: { status: 'PENDING' },
          after: { status: 'CANCELLED', reason: cancellation.reason }
        })
      })
    },

    async confirmRefund(tenantId, establishmentId, refundId, confirmation) {
      await (db as unknown as { $transaction: <T>(fn: (tx: Db) => Promise<T>) => Promise<T> }).$transaction(async (tx) => {
        const refund = await tx.refund.findFirst({ where: { id: refundId, tenantId }, select: { id: true, orderId: true, paymentId: true } })
        if (!refund) throw fail.notFound('Remboursement introuvable')
        const order = await tx.order.findFirst({ where: { id: refund.orderId, tenantId, establishmentId }, select: { id: true } })
        if (!order) throw fail.tenantMismatch()
        const result = await tx.refund.updateMany({
          where: { id: refundId, tenantId, status: 'PENDING' },
          data: { status: 'CONFIRMED', providerReference: confirmation.providerReference }
        })
        if (result.count === 0) throw fail.transition('Seul un remboursement en attente peut être confirmé')
        await recomputeOrderPaymentState(tx, tenantId, refund.orderId)
        await recordAuditInTx(tx, {
          tenantId,
          actorId: confirmation.confirmedByUserId,
          action: 'REFUND_CONFIRMED',
          entityType: 'Refund',
          entityId: refundId,
          before: { status: 'PENDING' },
          after: { status: 'CONFIRMED', providerReference: confirmation.providerReference }
        })
      })
    }
  }
}
