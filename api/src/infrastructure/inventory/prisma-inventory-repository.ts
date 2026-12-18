import { Prisma, type PrismaClient } from '../../../generated/prisma/client'
import { fail } from '../../shared/errors/app-error'
import type { StockMovementDraft } from '../../modules/inventory/inventory.types'

type Db = PrismaClient | Prisma.TransactionClient

export interface InventoryRepository {
  findIngredientQuantity(tenantId: string, ingredientId: string): Promise<number | null>
  recordMovement(draft: StockMovementDraft, expectedQuantity: number, nextQuantity: number): Promise<{ id: string }>
}

export function createPrismaInventoryRepository(db: Db): InventoryRepository {
  const transact = <T>(fn: (tx: Db) => Promise<T>): Promise<T> =>
    (db as unknown as { $transaction: <T>(fn: (tx: Db) => Promise<T>) => Promise<T> }).$transaction(fn)

  return {
    async findIngredientQuantity(tenantId, ingredientId) {
      const ingredient = await db.ingredient.findFirst({
        where: { id: ingredientId, tenantId },
        select: { quantityOnHand: true }
      })
      return ingredient?.quantityOnHand ?? null
    },

    async recordMovement(draft, expectedQuantity, nextQuantity) {
      return transact(async (tx) => {
        const establishment = await tx.establishment.findFirst({
          where: { id: draft.establishmentId, tenantId: draft.tenantId },
          select: { id: true }
        })
        if (!establishment) throw fail.tenantMismatch()

        const locked = await tx.$queryRaw<Array<{ quantityOnHand: number }>>(Prisma.sql`
          SELECT "quantityOnHand" AS "quantityOnHand"
          FROM "Ingredient"
          WHERE "id" = ${draft.ingredientId} AND "tenantId" = ${draft.tenantId}
          FOR UPDATE
        `)
        if (locked.length === 0) throw fail.tenantMismatch()
        if (locked[0].quantityOnHand !== expectedQuantity) {
          throw fail.conflict('Le stock a changé; recharger le comptage avant de continuer')
        }

        const updated = await tx.ingredient.updateMany({
          where: { id: draft.ingredientId, tenantId: draft.tenantId, quantityOnHand: expectedQuantity },
          data: { quantityOnHand: nextQuantity }
        })
        if (updated.count === 0) throw fail.conflict('Le stock a changé; recharger le comptage avant de continuer')

        const movement = await tx.stockMovement.create({
          data: {
            tenantId: draft.tenantId,
            establishmentId: draft.establishmentId,
            ingredientId: draft.ingredientId,
            type: draft.type,
            quantity: draft.signedQuantity,
            source: draft.source,
            correctsMovementId: draft.correctsMovementId,
            reference: draft.reference,
            note: draft.reason,
            actorId: draft.actorId,
            createdAt: draft.createdAt
          },
          select: { id: true }
        })
        return movement
      })
    }
  }
}
