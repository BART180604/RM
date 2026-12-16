import { Prisma } from '../../../generated/prisma/client'
import type { PrismaClient } from '../../../generated/prisma/client'

type Db = PrismaClient | Prisma.TransactionClient
import { fail } from '../../shared/errors/app-error'
import type {
  TenantDraft,
  TenantPersistencePort,
  TenantReactivation,
  TenantRecord,
  TenantSuspension
} from '../../modules/tenants/tenants.types'

export interface TenantRepository extends TenantPersistencePort {
  findById(tenantId: string): Promise<TenantRecord | null>
  findBySlug(slug: string): Promise<TenantRecord | null>
}

function toRecord(tenant: { id: string; slug: string; status: 'ACTIVE' | 'SUSPENDED' }): TenantRecord {
  return { id: tenant.id, slug: tenant.slug, state: tenant.status }
}

export function createPrismaTenantRepository(db: Db): TenantRepository {
  return {
    async findById(tenantId: string): Promise<TenantRecord | null> {
      const tenant = await db.tenant.findUnique({ where: { id: tenantId }, select: { id: true, slug: true, status: true } })
      return tenant ? toRecord(tenant) : null
    },

    async findBySlug(slug: string): Promise<TenantRecord | null> {
      const tenant = await db.tenant.findUnique({ where: { slug }, select: { id: true, slug: true, status: true } })
      return tenant ? toRecord(tenant) : null
    },

    async create(draft: TenantDraft): Promise<{ id: string }> {
      try {
        const tenant = await db.tenant.create({
          data: {
            name: draft.name,
            slug: draft.slug,
            currency: draft.currency,
            timezone: draft.timezone,
            status: 'ACTIVE'
          },
          select: { id: true }
        })
        return tenant
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          throw fail.conflict('Un tenant porte déjà cet identifiant')
        }
        throw error
      }
    },

    async suspend(tenantId: string, suspension: TenantSuspension): Promise<void> {
      const result = await db.tenant.updateMany({
        where: { id: tenantId, status: 'ACTIVE' },
        data: { status: 'SUSPENDED', suspendedAt: suspension.suspendedAt, suspensionReason: suspension.reason }
      })
      if (result.count === 0) {
        const exists = await db.tenant.findUnique({ where: { id: tenantId }, select: { id: true, status: true } })
        if (!exists) throw fail.notFound('Tenant introuvable')
        throw fail.conflict('Le tenant est déjà suspendu')
      }
    },

    async reactivate(tenantId: string, _reactivation: TenantReactivation): Promise<void> {
      const result = await db.tenant.updateMany({
        where: { id: tenantId, status: 'SUSPENDED' },
        data: { status: 'ACTIVE', suspendedAt: null, suspensionReason: null }
      })
      if (result.count === 0) {
        const exists = await db.tenant.findUnique({ where: { id: tenantId }, select: { id: true } })
        if (!exists) throw fail.notFound('Tenant introuvable')
        throw fail.conflict('Le tenant n est pas suspendu')
      }
    }
  }
}
