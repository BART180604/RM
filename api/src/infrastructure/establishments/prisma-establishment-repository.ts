import { Prisma } from '../../../generated/prisma/client'
import type { PrismaClient } from '../../../generated/prisma/client'
import { fail } from '../../shared/errors/app-error'
import { recordAuditWith } from '../../shared/audit/audit.service'
import type {
  EstablishmentDeactivation,
  EstablishmentDraft,
  EstablishmentPersistencePort,
  EstablishmentReactivation,
  EstablishmentRecord
} from '../../modules/establishments/establishments.types'

type Db = PrismaClient | Prisma.TransactionClient

export interface EstablishmentRepository extends EstablishmentPersistencePort {
  findById(tenantId: string, establishmentId: string): Promise<EstablishmentRecord | null>
  countActive(tenantId: string): Promise<number>
  listNames(tenantId: string): Promise<string[]>
}

export function createPrismaEstablishmentRepository(db: Db): EstablishmentRepository {
  return {
    async findById(tenantId, establishmentId) {
      const row = await db.establishment.findFirst({
        where: { id: establishmentId, tenantId },
        select: { id: true, name: true, isActive: true }
      })
      return row ?? null
    },

    async countActive(tenantId) {
      return db.establishment.count({ where: { tenantId, isActive: true } })
    },

    async listNames(tenantId) {
      const rows = await db.establishment.findMany({ where: { tenantId }, select: { name: true } })
      return rows.map((row) => row.name)
    },

    async create(draft: EstablishmentDraft) {
      try {
        const establishment = await db.establishment.create({
          data: {
            tenantId: draft.tenantId,
            name: draft.name,
            address: draft.address,
            phone: draft.phone,
            taxRateBps: draft.taxRateBps,
            openingHours: draft.openingHours === null ? Prisma.DbNull : (draft.openingHours as Prisma.InputJsonValue),
            isActive: true
          },
          select: { id: true }
        })
        return establishment
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          throw fail.conflict('Un établissement porte déjà ce nom')
        }
        throw error
      }
    },

    async deactivate(tenantId, establishmentId, deactivation: EstablishmentDeactivation) {
      const result = await db.establishment.updateMany({
        where: { id: establishmentId, tenantId, isActive: true },
        data: {
          isActive: false,
          deactivatedAt: deactivation.deactivatedAt,
          deactivationReason: deactivation.reason
        }
      })
      if (result.count === 0) {
        const exists = await db.establishment.findFirst({ where: { id: establishmentId, tenantId }, select: { id: true } })
        if (!exists) throw fail.notFound('Établissement introuvable')
        throw fail.conflict('L établissement est déjà désactivé')
      }
      await recordAuditWith(db, {
        tenantId,
        actorId: deactivation.deactivatedByUserId,
        action: 'ESTABLISHMENT_DEACTIVATED',
        entityType: 'Establishment',
        entityId: establishmentId,
        before: { isActive: true },
        after: {
          isActive: false,
          reason: deactivation.reason,
          deactivatedAt: deactivation.deactivatedAt.toISOString()
        }
      })
    },

    async reactivate(tenantId, establishmentId, reactivation: EstablishmentReactivation) {
      const result = await db.establishment.updateMany({
        where: { id: establishmentId, tenantId, isActive: false },
        data: { isActive: true, deactivatedAt: null, deactivationReason: null }
      })
      if (result.count === 0) {
        const exists = await db.establishment.findFirst({ where: { id: establishmentId, tenantId }, select: { id: true } })
        if (!exists) throw fail.notFound('Établissement introuvable')
        throw fail.conflict('L établissement est déjà actif')
      }
      await recordAuditWith(db, {
        tenantId,
        actorId: reactivation.reactivatedByUserId,
        action: 'ESTABLISHMENT_REACTIVATED',
        entityType: 'Establishment',
        entityId: establishmentId,
        before: { isActive: false },
        after: { isActive: true }
      })
    }
  }
}
