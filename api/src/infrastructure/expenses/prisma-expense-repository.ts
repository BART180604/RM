import { Prisma, type PrismaClient } from '../../../generated/prisma/client'
import { fail } from '../../shared/errors/app-error'
import { recordAuditInTx, recordAuditWith } from '../../shared/audit/audit.service'
import type {
  ExpenseCategory,
  ExpenseCancellation,
  ExpenseDraft,
  ExpensePersistencePort,
  ExpenseSource,
  ExpenseState,
  ExpenseStateRecord
} from '../../modules/expenses/expenses.types'

type Db = PrismaClient | Prisma.TransactionClient

export interface ExpenseRepository extends ExpensePersistencePort {
  findExpense(
    tenantId: string,
    establishmentId: string,
    expenseId: string
  ): Promise<ExpenseStateRecord | null>
}

function toState(value: string): ExpenseState {
  return value as ExpenseState
}

function toCategory(value: string): ExpenseCategory {
  return value as ExpenseCategory
}

function toSource(value: string): ExpenseSource {
  return value as ExpenseSource
}

export function createPrismaExpenseRepository(db: Db): ExpenseRepository {
  const transact = <T>(fn: (tx: Db) => Promise<T>): Promise<T> =>
    (db as unknown as { $transaction: <T>(fn: (tx: Db) => Promise<T>) => Promise<T> }).$transaction(fn)

  return {
    async findExpense(tenantId, establishmentId, expenseId) {
      const expense = await db.expense.findFirst({
        where: { id: expenseId, tenantId, establishmentId },
        select: { id: true, state: true, category: true, amountCents: true, paidFrom: true }
      })
      if (!expense) return null
      return {
        id: expense.id,
        state: toState(String(expense.state)),
        category: toCategory(String(expense.category)),
        amountCents: expense.amountCents,
        paidFrom: toSource(String(expense.paidFrom))
      }
    },

    async create(draft) {
      const expense = await db.expense.create({
        data: {
          tenantId: draft.tenantId,
          establishmentId: draft.establishmentId,
          category: draft.category,
          amountCents: draft.amountCents,
          spentAt: draft.spentAt,
          paidFrom: draft.paidFrom,
          state: 'RECORDED',
          note: draft.note,
          receiptUrl: draft.receiptUrl,
          createdById: draft.createdByUserId,
          createdAt: draft.createdAt
        },
        select: { id: true }
      })
      await recordAuditWith(db, {
        tenantId: draft.tenantId,
        actorId: draft.createdByUserId,
        action: 'EXPENSE_RECORDED',
        entityType: 'Expense',
        entityId: expense.id,
        after: {
          category: draft.category,
          amountCents: draft.amountCents,
          paidFrom: draft.paidFrom,
          spentAt: draft.spentAt.toISOString()
        }
      })
      return { id: expense.id }
    },

    async cancel(tenantId, establishmentId, expenseId, cancellation) {
      await transact(async (tx) => {
        const expense = await tx.expense.findFirst({
          where: { id: expenseId, tenantId, establishmentId },
          select: { id: true, state: true }
        })
        if (!expense) throw fail.tenantMismatch()
        if (toState(String(expense.state)) !== 'RECORDED') {
          throw fail.transition('Cette dépense est déjà annulée')
        }
        const updated = await tx.expense.updateMany({
          where: { id: expenseId, tenantId, establishmentId, state: 'RECORDED' },
          data: {
            state: 'CANCELLED',
            cancellationReason: cancellation.reason,
            cancelledAt: cancellation.cancelledAt,
            cancelledById: cancellation.cancelledByUserId
          }
        })
        if (updated.count === 0) throw fail.conflict('Le statut de la dépense a changé')
        await recordAuditInTx(tx, {
          tenantId,
          actorId: cancellation.cancelledByUserId,
          action: 'EXPENSE_CANCELLED',
          entityType: 'Expense',
          entityId: expenseId,
          before: { state: 'RECORDED' },
          after: {
            state: 'CANCELLED',
            reason: cancellation.reason,
            cancelledAt: cancellation.cancelledAt.toISOString()
          }
        })
      })
    }
  }
}
