import { Prisma, type PrismaClient } from '../../../generated/prisma/client'
import { fail } from '../../shared/errors/app-error'
import type {
  ReportCashSession,
  ReportOrder,
  ReportOrderState,
  ReportPayment,
  ReportPaymentMethod,
  ReportPaymentState,
  ReportRefund,
  ReportRefundState,
  ServiceJournalInput,
  ServiceJournalReader
} from '../../modules/analytics/analytics.types'

type Db = PrismaClient | Prisma.TransactionClient

// Fenêtre large autour du jour UTC : couvre tous les fuseaux (-12 à +14)
// avant le filtrage exact par jour de service dans les règles.
const WINDOW_BEFORE_MS = 15 * 3_600_000
const WINDOW_AFTER_MS = 39 * 3_600_000

function dayStart(day: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day)
  if (!match) throw fail.validation('Jour de service invalide (AAAA-MM-JJ attendu)')
  const year = Number(match[1])
  const month = Number(match[2])
  const date = Number(match[3])
  const center = Date.UTC(year, month - 1, date)
  const parsed = new Date(center)
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== date
  ) {
    throw fail.validation('Jour de service invalide (AAAA-MM-JJ attendu)')
  }
  return center
}

function window(day: string): { from: Date; to: Date } {
  const center = dayStart(day)
  return {
    from: new Date(center - WINDOW_BEFORE_MS),
    to: new Date(center + WINDOW_AFTER_MS)
  }
}

/**
 * Lecture bornée pour le journal de service.
 *
 * Production et stock restent vides tant que leurs instantanés ne sont pas
 * modélisés : la production n'a pas encore de quantités vendues/perdues
 * fiables, et un comptage physique ne conserve ni le théorique ni la valeur
 * au moment du comptage. La complétude du journal signale ces absences.
 */
export function createPrismaServiceJournalReader(db: Db): ServiceJournalReader {
  return {
    async read({ tenantId, establishmentId, timeZone, day }): Promise<ServiceJournalInput> {
      const establishment = await db.establishment.findFirst({
        where: { id: establishmentId, tenantId },
        select: { id: true }
      })
      if (!establishment) throw fail.tenantMismatch()

      const { from, to } = window(day)

      const [orders, payments, refunds, cashSessions] = await Promise.all([
        db.order.findMany({
          where: { tenantId, establishmentId, createdAt: { gte: from, lt: to } },
          select: { id: true, createdAt: true, orderState: true, totalCents: true }
        }),
        db.payment.findMany({
          where: { tenantId, order: { establishmentId }, createdAt: { gte: from, lt: to } },
          select: { id: true, createdAt: true, method: true, status: true, amountCents: true }
        }),
        db.refund.findMany({
          where: { tenantId, order: { establishmentId }, createdAt: { gte: from, lt: to } },
          select: { id: true, createdAt: true, status: true, amountCents: true }
        }),
        db.cashSession.findMany({
          where: {
            tenantId,
            establishmentId,
            openedAt: { lt: to },
            OR: [{ closedAt: null }, { closedAt: { gte: from } }]
          },
          select: {
            id: true,
            openedAt: true,
            closedAt: true,
            expectedAmountCents: true,
            countedAmountCents: true,
            varianceCents: true,
            varianceReason: true
          }
        })
      ])

      return {
        timeZone,
        orders: orders.map<ReportOrder>((order) => ({
          id: order.id,
          createdAt: order.createdAt,
          orderState: String(order.orderState) as ReportOrderState,
          totalCents: order.totalCents
        })),
        payments: payments.map<ReportPayment>((payment) => ({
          id: payment.id,
          createdAt: payment.createdAt,
          method: String(payment.method) as ReportPaymentMethod,
          status: String(payment.status) as ReportPaymentState,
          amountCents: payment.amountCents
        })),
        refunds: refunds.map<ReportRefund>((refund) => ({
          id: refund.id,
          createdAt: refund.createdAt,
          status: String(refund.status) as ReportRefundState,
          amountCents: refund.amountCents
        })),
        cashSessions: cashSessions.map<ReportCashSession>((session) => ({
          id: session.id,
          openedAt: session.openedAt,
          closedAt: session.closedAt,
          state: session.closedAt === null ? 'OPEN' : 'CLOSED',
          // Non utilisé par les règles ; une session ouverte n'a pas de solde arrêté.
          expectedAmountCents: session.expectedAmountCents ?? 0,
          countedAmountCents: session.countedAmountCents,
          varianceCents: session.varianceCents,
          varianceReason: session.varianceReason
        })),
        productionRecords: [],
        stockCounts: []
      }
    }
  }
}
