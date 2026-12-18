import { Prisma, type PrismaClient } from '../../../generated/prisma/client'
import { fail } from '../../shared/errors/app-error'
import type {
  ProductionBatchDraft,
  ProductionPlanConfirmation,
  ProductionPlanDraft,
  ProductionPlanRecord,
  WasteDeclarationDraft
} from '../../modules/production/production.types'

type Db = PrismaClient | Prisma.TransactionClient

export interface ProductionRepository {
  findPlan(tenantId: string, establishmentId: string, planId: string): Promise<ProductionPlanRecord | null>
  createPlan(draft: ProductionPlanDraft): Promise<{ id: string }>
  confirmPlan(
    tenantId: string,
    establishmentId: string,
    planId: string,
    confirmation: ProductionPlanConfirmation
  ): Promise<void>
  recordBatch(draft: ProductionBatchDraft): Promise<{ id: string }>
  declareWaste(draft: WasteDeclarationDraft): Promise<{ id: string }>
}

function toWasteReason(value: WasteDeclarationDraft['reason']) {
  return value
}

export function createPrismaProductionRepository(db: Db): ProductionRepository {
  const transact = <T>(fn: (tx: Db) => Promise<T>): Promise<T> =>
    (db as unknown as { $transaction: <T>(fn: (tx: Db) => Promise<T>) => Promise<T> }).$transaction(fn)

  const assertProduct = async (tx: Db, tenantId: string, establishmentId: string, productId: string) => {
    const product = await tx.product.findFirst({
      where: { id: productId, tenantId, establishmentId },
      select: { id: true }
    })
    if (!product) throw fail.tenantMismatch()
  }

  return {
    async findPlan(tenantId, establishmentId, planId) {
      const plan = await db.productionPlan.findFirst({
        where: { id: planId, tenantId, establishmentId },
        select: { confirmedById: true, confirmedAt: true }
      })
      return plan ? { confirmedByUserId: plan.confirmedById, confirmedAt: plan.confirmedAt } : null
    },

    async createPlan(draft) {
      try {
        await assertProduct(db, draft.tenantId, draft.establishmentId, draft.productId)
        const plan = await db.productionPlan.create({
          data: {
            tenantId: draft.tenantId,
            establishmentId: draft.establishmentId,
            productId: draft.productId,
            serviceDate: draft.serviceDate,
            serviceLabel: draft.serviceLabel,
            suggestedQuantity: draft.suggestedQuantity,
            suggestionSources: draft.suggestionSources.length > 0 ? draft.suggestionSources as unknown as Prisma.InputJsonValue : Prisma.JsonNull,
            targetQuantity: draft.targetQuantity,
            confirmedById: null,
            confirmedAt: null,
            createdById: draft.createdByUserId,
            createdAt: draft.createdAt
          },
          select: { id: true }
        })
        return plan
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          throw fail.conflict('Un plan existe déjà pour ce service')
        }
        throw error
      }
    },

    async confirmPlan(tenantId, establishmentId, planId, confirmation) {
      await transact(async (tx) => {
        const plan = await tx.productionPlan.findFirst({
          where: { id: planId, tenantId, establishmentId },
          select: { id: true, confirmedAt: true }
        })
        if (!plan) throw fail.tenantMismatch()
        if (plan.confirmedAt !== null) throw fail.conflict('Le plan de production est déjà confirmé')
        const updated = await tx.productionPlan.updateMany({
          where: { id: planId, tenantId, establishmentId, confirmedAt: null },
          data: {
            targetQuantity: confirmation.targetQuantity,
            confirmedById: confirmation.confirmedByUserId,
            confirmedAt: confirmation.confirmedAt
          }
        })
        if (updated.count === 0) throw fail.conflict('Le plan de production est déjà confirmé')
      })
    },

    async recordBatch(draft) {
      return transact(async (tx) => {
        await assertProduct(tx, draft.tenantId, draft.establishmentId, draft.productId)
        if (draft.planId !== null) {
          const plan = await tx.productionPlan.findFirst({
            where: { id: draft.planId, tenantId: draft.tenantId, establishmentId: draft.establishmentId },
            select: { id: true, confirmedAt: true }
          })
          if (!plan) throw fail.tenantMismatch()
          if (plan.confirmedAt === null) throw fail.validation('Le plan de production doit être confirmé')
        }
        const batch = await tx.productionBatch.create({
          data: {
            tenantId: draft.tenantId,
            establishmentId: draft.establishmentId,
            planId: draft.planId,
            productId: draft.productId,
            producedQuantity: draft.producedQuantity,
            preparedAt: draft.preparedAt,
            bestBeforeAt: draft.bestBeforeAt,
            producedById: draft.producedByUserId,
            createdAt: draft.createdAt
          },
          select: { id: true }
        })
        return batch
      })
    },

    async declareWaste(draft) {
      return transact(async (tx) => {
        await assertProduct(tx, draft.tenantId, draft.establishmentId, draft.productId)
        if (draft.batchId !== null) {
          const batch = await tx.productionBatch.findFirst({
            where: { id: draft.batchId, tenantId: draft.tenantId, establishmentId: draft.establishmentId },
            select: { id: true }
          })
          if (!batch) throw fail.tenantMismatch()
        }
        const waste = await tx.wasteRecord.create({
          data: {
            tenantId: draft.tenantId,
            establishmentId: draft.establishmentId,
            productId: draft.productId,
            batchId: draft.batchId,
            quantity: draft.quantity,
            reason: toWasteReason(draft.reason),
            estimatedValueCents: draft.estimatedValueCents,
            declaredById: draft.declaredByUserId,
            createdAt: draft.declaredAt
          },
          select: { id: true }
        })
        return waste
      })
    }
  }
}
