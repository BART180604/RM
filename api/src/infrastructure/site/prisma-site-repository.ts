import { Prisma, type PrismaClient } from '../../../generated/prisma/client'
import { fail } from '../../shared/errors/app-error'
import { recordAuditWith } from '../../shared/audit/audit.service'
import type {
  PublicMenu,
  PublicSiteConfig,
  SiteConfigSnapshot,
  SiteDraft,
  SitePersistencePort,
  SiteVersionRecord,
  SiteVersionState
} from '../../modules/site/site.types'

type Db = PrismaClient | Prisma.TransactionClient

export interface SiteRepository extends SitePersistencePort {
  findConfig(tenantId: string, establishmentId: string): Promise<SiteConfigSnapshot>
  findPublicConfig(slug: string): Promise<PublicSiteConfig | null>
  findPublicMenu(slug: string): Promise<PublicMenu | null>
  resolvePublicEstablishment(
    slug: string
  ): Promise<{ tenantId: string; establishmentId: string } | null>
}

type VersionRow = {
  id: string
  status: string
  templateId: string
  themeId: string
  note: string
  document: Prisma.JsonValue
  createdByUserId: string | null
  createdAt: Date
}

function toVersion(row: VersionRow | null | undefined): SiteVersionRecord | null {
  if (!row) return null
  return {
    id: row.id,
    status: row.status as SiteVersionState,
    templateId: row.templateId,
    themeId: row.themeId,
    note: row.note,
    document: row.document,
    createdByUserId: row.createdByUserId,
    createdAt: row.createdAt
  }
}

export function createPrismaSiteRepository(db: Db): SiteRepository {
  const transact = <T>(fn: (tx: Db) => Promise<T>): Promise<T> =>
    (db as unknown as { $transaction: <T>(fn: (tx: Db) => Promise<T>) => Promise<T> }).$transaction(fn)

  return {
    async findConfig(tenantId, establishmentId) {
      const config = await db.siteConfig.findUnique({
        where: { tenantId_establishmentId: { tenantId, establishmentId } },
        select: { draftVersion: true, publishedVersion: true }
      })
      return {
        draft: toVersion(config?.draftVersion),
        published: toVersion(config?.publishedVersion)
      }
    },

    async findPublicConfig(slug) {
      const tenant = await db.tenant.findUnique({
        where: { slug },
        select: { id: true, name: true, status: true }
      })
      if (!tenant || tenant.status !== 'ACTIVE') return null
      const config = await db.siteConfig.findFirst({
        where: { tenantId: tenant.id, publishedVersionId: { not: null } },
        orderBy: { updatedAt: 'desc' },
        select: { establishmentId: true, publishedVersion: true }
      })
      const version = config?.publishedVersion
      if (!version) return null
      return {
        tenantId: tenant.id,
        establishmentId: config.establishmentId,
        tenantName: tenant.name,
        tenantSlug: slug,
        templateId: version.templateId,
        themeId: version.themeId,
        document: version.document,
        publishedAt: version.createdAt
      }
    },

    async resolvePublicEstablishment(slug) {
      const tenant = await db.tenant.findUnique({
        where: { slug },
        select: { id: true, status: true }
      })
      if (!tenant || tenant.status !== 'ACTIVE') return null
      const establishment = await db.establishment.findFirst({
        where: { tenantId: tenant.id, isActive: true },
        orderBy: { createdAt: 'asc' },
        select: { id: true }
      })
      return establishment
        ? { tenantId: tenant.id, establishmentId: establishment.id }
        : null
    },

    async findPublicMenu(slug) {
      const tenant = await db.tenant.findUnique({
        where: { slug },
        select: { id: true, name: true, currency: true, status: true }
      })
      if (!tenant || tenant.status !== 'ACTIVE') return null
      // V1 : un seul site public par tenant, servi par son premier établissement actif.
      const establishment = await db.establishment.findFirst({
        where: { tenantId: tenant.id, isActive: true },
        orderBy: { createdAt: 'asc' },
        select: { id: true }
      })
      if (!establishment) return null
      const categories = await db.category.findMany({
        where: {
          tenantId: tenant.id,
          establishmentId: establishment.id,
          isOpen: true
        },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        select: {
          id: true,
          name: true,
          products: {
            orderBy: { name: 'asc' },
            select: {
              id: true,
              name: true,
              description: true,
              priceCents: true,
              photoUrl: true,
              allergens: true,
              prepTimeMinutes: true,
              isAvailable: true,
              disabledReason: true,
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
          }
        }
      })
      return {
        tenantName: tenant.name,
        tenantSlug: slug,
        currency: tenant.currency,
        categories: categories
          .filter((category) => category.products.length > 0)
          .map((category) => ({
            id: category.id,
            name: category.name,
            items: category.products.map((product) => ({
              id: product.id,
              name: product.name,
              description: product.description,
              priceCents: product.priceCents,
              photoUrl: product.photoUrl,
              allergens: product.allergens,
              prepMinutes: product.prepTimeMinutes ?? 0,
              available: product.isAvailable,
              availabilityReason: product.disabledReason,
              modifierGroups: product.modifierGroups
            }))
          }))
      }
    },

    async saveDraft(draft: SiteDraft) {
      return transact(async (tx) => {
        const establishment = await tx.establishment.findFirst({
          where: { id: draft.establishmentId, tenantId: draft.tenantId },
          select: { id: true }
        })
        if (!establishment) throw fail.tenantMismatch()

        const config = await tx.siteConfig.upsert({
          where: {
            tenantId_establishmentId: {
              tenantId: draft.tenantId,
              establishmentId: draft.establishmentId
            }
          },
          update: {},
          create: {
            tenantId: draft.tenantId,
            establishmentId: draft.establishmentId
          },
          select: { id: true, draftVersionId: true }
        })

        let versionId: string
        if (config.draftVersionId !== null) {
          const updated = await tx.siteConfigVersion.updateMany({
            where: { id: config.draftVersionId, siteConfigId: config.id, status: 'DRAFT' },
            data: {
              document: draft.document as Prisma.InputJsonValue,
              templateId: draft.templateId,
              themeId: draft.themeId,
              note: draft.note
            }
          })
          if (updated.count === 0) throw fail.conflict('Le brouillon du site a changé')
          versionId = config.draftVersionId
        } else {
          const version = await tx.siteConfigVersion.create({
            data: {
              siteConfigId: config.id,
              document: draft.document as Prisma.InputJsonValue,
              templateId: draft.templateId,
              themeId: draft.themeId,
              status: 'DRAFT',
              note: draft.note,
              createdByUserId: draft.createdByUserId,
              createdAt: draft.createdAt
            },
            select: { id: true }
          })
          await tx.siteConfig.update({
            where: { id: config.id },
            data: { draftVersionId: version.id }
          })
          versionId = version.id
        }

        await recordAuditWith(tx, {
          tenantId: draft.tenantId,
          actorId: draft.createdByUserId,
          action: 'SITE_DRAFT_SAVED',
          entityType: 'SiteConfigVersion',
          entityId: versionId,
          after: { templateId: draft.templateId, themeId: draft.themeId, note: draft.note }
        })
        return { versionId }
      })
    },

    async publish(tenantId, establishmentId, actorId, now) {
      return transact(async (tx) => {
        await tx.$queryRaw`SELECT id FROM "SiteConfig" WHERE "tenantId" = ${tenantId} AND "establishmentId" = ${establishmentId} FOR UPDATE`
        const config = await tx.siteConfig.findUnique({
          where: { tenantId_establishmentId: { tenantId, establishmentId } },
          select: { id: true, draftVersionId: true, publishedVersionId: true }
        })
        if (!config || config.draftVersionId === null) {
          throw fail.transition('Aucun brouillon à publier')
        }

        if (config.publishedVersionId !== null) {
          await tx.siteConfigVersion.update({
            where: { id: config.publishedVersionId },
            data: { status: 'ARCHIVED' }
          })
        }
        await tx.siteConfigVersion.update({
          where: { id: config.draftVersionId },
          data: { status: 'PUBLISHED' }
        })
        await tx.siteConfig.update({
          where: { id: config.id },
          data: { draftVersionId: null, publishedVersionId: config.draftVersionId }
        })

        await recordAuditWith(tx, {
          tenantId,
          actorId,
          action: 'SITE_PUBLISHED',
          entityType: 'SiteConfigVersion',
          entityId: config.draftVersionId,
          before: { publishedVersionId: config.publishedVersionId },
          after: { publishedVersionId: config.draftVersionId, publishedAt: now.toISOString() }
        })
        return { versionId: config.draftVersionId }
      })
    }
  }
}
