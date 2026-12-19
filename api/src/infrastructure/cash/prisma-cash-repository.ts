import type { PrismaClient } from '../../../generated/prisma/client'
import { Prisma } from '../../../generated/prisma/client'
import { fail } from '../../shared/errors/app-error'
import { recordAuditInTx, recordAuditWith } from '../../shared/audit/audit.service'
import type { CashClosure, CashSessionDraft, CashSessionRecord } from '../../modules/cash/cash.types'

type Db = PrismaClient | Prisma.TransactionClient

export interface CashRepository {
  listSessionsByEstablishment(tenantId: string, establishmentId: string): Promise<CashSessionRecord[]>
  findOpenSession(tenantId: string, establishmentId: string): Promise<(CashSessionRecord & { tenantId: string; establishmentId: string }) | null>
  findSessionById(tenantId: string, establishmentId: string, sessionId: string): Promise<(CashSessionRecord & { tenantId: string; establishmentId: string }) | null>
  openSession(draft: CashSessionDraft): Promise<{ id: string }>
  getCashFlow(tenantId: string, establishmentId: string, session: CashSessionRecord): Promise<{
    openingAmountCents: number
    confirmedCashPaymentsCents: number
    confirmedCashRefundsCents: number
    cashExpensesCents: number
  }>
  closeSession(tenantId: string, establishmentId: string, sessionId: string, closure: CashClosure): Promise<void>
}

function toRecord(row: { id: string; openingAmountCents: number; openedAt: Date; closedAt: Date | null }): CashSessionRecord {
  return {
    id: row.id,
    status: row.closedAt === null ? 'OPEN' : 'CLOSED',
    openingAmountCents: row.openingAmountCents,
    openedAt: row.openedAt,
    closedAt: row.closedAt
  }
}

export function createPrismaCashRepository(db: Db): CashRepository {
  return {
    async listSessionsByEstablishment(tenantId, establishmentId) {
      const rows = await db.cashSession.findMany({
        where: { tenantId, establishmentId },
        select: { id: true, openingAmountCents: true, openedAt: true, closedAt: true },
        orderBy: { openedAt: 'desc' }
      })
      return rows.map(toRecord)
    },

    async findOpenSession(tenantId, establishmentId) {
      const row = await db.cashSession.findFirst({
        where: { tenantId, establishmentId, closedAt: null },
        select: { id: true, tenantId: true, establishmentId: true, openingAmountCents: true, openedAt: true, closedAt: true }
      })
      return row ? { ...toRecord(row), tenantId: row.tenantId, establishmentId: row.establishmentId } : null
    },

    async findSessionById(tenantId, establishmentId, sessionId) {
      const row = await db.cashSession.findFirst({
        where: { id: sessionId, tenantId, establishmentId },
        select: { id: true, tenantId: true, establishmentId: true, openingAmountCents: true, openedAt: true, closedAt: true }
      })
      return row ? { ...toRecord(row), tenantId: row.tenantId, establishmentId: row.establishmentId } : null
    },

    async openSession(draft) {
      try {
        return await (db as unknown as { $transaction: <T>(fn: (tx: Db) => Promise<T>) => Promise<T> }).$transaction(async (tx) => {
          const existing = await tx.cashSession.findFirst({
            where: { tenantId: draft.tenantId, establishmentId: draft.establishmentId, closedAt: null },
            select: { id: true }
          })
          if (existing) {
            throw fail.conflict('Une session de caisse est déjà ouverte pour cet établissement')
          }
          const session = await tx.cashSession.create({
            data: {
              tenantId: draft.tenantId,
              establishmentId: draft.establishmentId,
              openedById: draft.openedByUserId,
              openingAmountCents: draft.openingAmountCents,
              openedAt: draft.openedAt
            },
            select: { id: true }
          })
          await recordAuditInTx(tx, {
            tenantId: draft.tenantId,
            actorId: draft.openedByUserId,
            action: 'CASH_SESSION_OPENED',
            entityType: 'CashSession',
            entityId: session.id,
            after: {
              openingAmountCents: draft.openingAmountCents,
              openedAt: draft.openedAt.toISOString()
            }
          })
          return { id: session.id }
        })
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          throw fail.conflict('Une session de caisse est déjà ouverte pour cet établissement')
        }
        throw error
      }
    },

    async getCashFlow(tenantId, establishmentId, session) {
      const openedAt = session.openedAt
      const closedAt = session.closedAt ?? new Date()
      const [payments, refunds, expenses] = await Promise.all([
        db.payment.aggregate({
          where: {
            tenantId,
            method: 'CASH',
            status: 'CONFIRMED',
            confirmedAt: { gte: openedAt, lte: closedAt },
            order: { establishmentId }
          },
          _sum: { amountCents: true }
        }),
        db.refund.aggregate({
          where: {
            tenantId,
            status: 'CONFIRMED',
            createdAt: { gte: openedAt, lte: closedAt },
            payment: { method: 'CASH' },
            order: { establishmentId }
          },
          _sum: { amountCents: true }
        }),
        db.expense.aggregate({
          where: {
            tenantId,
            establishmentId,
            paidFrom: 'CASH',
            state: 'RECORDED',
            spentAt: { gte: openedAt, lte: closedAt }
          },
          _sum: { amountCents: true }
        })
      ])
      return {
        openingAmountCents: session.openingAmountCents,
        confirmedCashPaymentsCents: payments._sum.amountCents ?? 0,
        confirmedCashRefundsCents: refunds._sum.amountCents ?? 0,
        cashExpensesCents: expenses._sum.amountCents ?? 0
      }
    },

    async closeSession(tenantId, establishmentId, sessionId, closure) {
      const result = await db.cashSession.updateMany({
        where: { id: sessionId, tenantId, establishmentId, closedAt: null },
        data: {
          closedAt: closure.closedAt,
          expectedAmountCents: closure.expectedAmountCents,
          countedAmountCents: closure.countedAmountCents,
          varianceCents: closure.varianceCents,
          varianceReason: closure.varianceReason
        }
      })
      if (result.count === 0) {
        const exists = await db.cashSession.findFirst({ where: { id: sessionId, tenantId, establishmentId }, select: { id: true } })
        if (!exists) throw fail.tenantMismatch()
        throw fail.transition('La session de caisse est déjà clôturée')
      }
      await recordAuditWith(db, {
        tenantId,
        actorId: closure.closedByUserId,
        action: 'CASH_SESSION_CLOSED',
        entityType: 'CashSession',
        entityId: sessionId,
        before: { status: 'OPEN' },
        after: {
          status: 'CLOSED',
          expectedAmountCents: closure.expectedAmountCents,
          countedAmountCents: closure.countedAmountCents,
          varianceCents: closure.varianceCents,
          varianceReason: closure.varianceReason,
          closedAt: closure.closedAt.toISOString()
        }
      })
    }
  }
}
