import { Prisma } from '../../../generated/prisma/client'
import type { PrismaClient } from '../../../generated/prisma/client'
import { fail } from '../../shared/errors/app-error'
import { recordAuditWith } from '../../shared/audit/audit.service'
import type {
  CatalogPersistencePort,
  CategoryClosure,
  CategoryDraft,
  CategoryState,
  ProductAvailabilityChange,
  ProductAvailabilityState,
  ProductCategoryState,
  ProductDraft
} from '../../modules/catalog/catalog.types'

type Db = PrismaClient | Prisma.TransactionClient

export interface CatalogRepository extends CatalogPersistencePort {
  findCategoryById(tenantId: string, establishmentId: string, categoryId: string): Promise<CategoryState | null>
  listCategories(tenantId: string, establishmentId: string): Promise<CategoryState[]>
  listProductCategoryStates(tenantId: string, establishmentId: string): Promise<ProductCategoryState[]>
  listProductNamesByCategory(tenantId: string, establishmentId: string, categoryId: string): Promise<string[]>
  findProductAvailability(tenantId: string, establishmentId: string, productId: string): Promise<ProductAvailabilityState | null>
  applyProductAvailabilityChange(tenantId: string, establishmentId: string, change: ProductAvailabilityChange): Promise<void>
  closeCategory(tenantId: string, establishmentId: string, closure: CategoryClosure): Promise<void>
}

export function createPrismaCatalogRepository(db: Db): CatalogRepository {
  return {
    async createCategory(draft: CategoryDraft) {
      try {
        const category = await db.category.create({
          data: {
            tenantId: draft.tenantId,
            establishmentId: draft.establishmentId,
            name: draft.name,
            sortOrder: draft.sortOrder,
            isOpen: true
          },
          select: { id: true }
        })
        return category
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          throw fail.conflict('Une catégorie porte déjà ce nom')
        }
        throw error
      }
    },

    async findCategoryById(tenantId, establishmentId, categoryId) {
      const row = await db.category.findFirst({
        where: { id: categoryId, tenantId, establishmentId },
        select: { id: true, name: true, isOpen: true }
      })
      return row ?? null
    },

    async listCategories(tenantId, establishmentId) {
      const rows = await db.category.findMany({
        where: { tenantId, establishmentId },
        select: { id: true, name: true, isOpen: true },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }]
      })
      return rows
    },

    async listProductCategoryStates(tenantId, establishmentId) {
      const rows = await db.product.findMany({
        where: { tenantId, establishmentId },
        select: { categoryId: true, isAvailable: true }
      })
      return rows
    },

    async listProductNamesByCategory(tenantId, establishmentId, categoryId) {
      const rows = await db.product.findMany({
        where: { tenantId, establishmentId, categoryId },
        select: { name: true }
      })
      return rows.map((row) => row.name)
    },

    async findProductAvailability(tenantId, establishmentId, productId) {
      const row = await db.product.findFirst({
        where: { id: productId, tenantId, establishmentId },
        select: { id: true, isAvailable: true, disabledReason: true }
      })
      if (!row) return null
      return { productId: row.id, isAvailable: row.isAvailable, disabledReason: row.disabledReason }
    },

    async createProduct(draft: ProductDraft) {
      const run = async (tx: Db) => {
        const category = await tx.category.findFirst({
          where: { id: draft.categoryId, tenantId: draft.tenantId, establishmentId: draft.establishmentId },
          select: { id: true, isOpen: true }
        })
        if (!category) throw fail.notFound('Catégorie introuvable')
        if (!category.isOpen) throw fail.conflict('La catégorie est fermée')

        const product = await tx.product.create({
          data: {
            tenantId: draft.tenantId,
            establishmentId: draft.establishmentId,
            categoryId: draft.categoryId,
            name: draft.name,
            description: draft.description,
            photoUrl: draft.photoUrl,
            priceCents: draft.priceCents,
            costCents: draft.costCents,
            prepTimeMinutes: draft.prepTimeMinutes,
            allergens: draft.allergens,
            isAvailable: draft.isAvailable,
            disabledReason: draft.disabledReason
          },
          select: { id: true }
        })

        for (const group of draft.modifierGroups) {
          const createdGroup = await tx.modifierGroup.create({
            data: {
              tenantId: draft.tenantId,
              productId: product.id,
              name: group.name,
              isRequired: group.isRequired,
              minSelections: group.minSelections,
              maxSelections: group.maxSelections
            },
            select: { id: true }
          })
          if (group.options.length > 0) {
            await tx.modifierOption.createMany({
              data: group.options.map((option) => ({
                tenantId: draft.tenantId,
                groupId: createdGroup.id,
                name: option.name,
                priceDeltaCents: option.priceDeltaCents,
                isAvailable: true
              }))
            })
          }
        }

        await recordAuditWith(tx, {
          tenantId: draft.tenantId,
          actorId: draft.createdByUserId,
          action: 'PRODUCT_CREATED',
          entityType: 'Product',
          entityId: product.id,
          after: {
            categoryId: draft.categoryId,
            priceCents: draft.priceCents,
            isAvailable: draft.isAvailable
          }
        })

        return { id: product.id }
      }

      try {
        return await (db as unknown as { $transaction: <T>(fn: (tx: Db) => Promise<T>) => Promise<T> }).$transaction(run)
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          throw fail.conflict('Un plat porte déjà ce nom')
        }
        throw error
      }
    },

    async applyProductAvailabilityChange(tenantId, establishmentId, change: ProductAvailabilityChange) {
      const result = await db.product.updateMany({
        where: { id: change.productId, tenantId, establishmentId, isAvailable: change.previousAvailability },
        data: { isAvailable: change.isAvailable, disabledReason: change.reason }
      })
      if (result.count === 0) {
        const exists = await db.product.findFirst({ where: { id: change.productId, tenantId, establishmentId }, select: { id: true } })
        if (!exists) throw fail.notFound('Plat introuvable')
        throw fail.conflict('Le plat est déjà dans cet état de disponibilité')
      }
      await recordAuditWith(db, {
        tenantId,
        actorId: change.actorId,
        action: 'PRODUCT_AVAILABILITY_CHANGED',
        entityType: 'Product',
        entityId: change.productId,
        before: { isAvailable: change.previousAvailability },
        after: { isAvailable: change.isAvailable, reason: change.reason }
      })
    },

    async closeCategory(tenantId, establishmentId, closure: CategoryClosure) {
      const result = await db.category.updateMany({
        where: { id: closure.categoryId, tenantId, establishmentId, isOpen: true },
        data: { isOpen: false, closedReason: closure.reason, closedAt: closure.closedAt }
      })
      if (result.count === 0) {
        const exists = await db.category.findFirst({ where: { id: closure.categoryId, tenantId, establishmentId }, select: { id: true } })
        if (!exists) throw fail.notFound('Catégorie introuvable')
        throw fail.conflict('La catégorie est déjà fermée')
      }
      await recordAuditWith(db, {
        tenantId,
        actorId: closure.actorId,
        action: 'CATEGORY_CLOSED',
        entityType: 'Category',
        entityId: closure.categoryId,
        before: { isOpen: true },
        after: { isOpen: false, reason: closure.reason, closedAt: closure.closedAt.toISOString() }
      })
    }
  }
}
