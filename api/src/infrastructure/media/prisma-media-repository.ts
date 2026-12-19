import type { Prisma, PrismaClient } from '../../../generated/prisma/client'
import { recordAuditWith } from '../../shared/audit/audit.service'
import type {
  MediaDraft,
  MediaPersistencePort
} from '../../modules/media/media.types'

type Db = PrismaClient | Prisma.TransactionClient

export function createPrismaMediaRepository(db: Db): MediaPersistencePort {
  return {
    async create(draft: MediaDraft) {
      const asset = await db.mediaAsset.create({
        data: {
          tenantId: draft.tenantId,
          storageKey: draft.storageKey,
          mimeType: draft.mimeType,
          sizeBytes: draft.sizeBytes,
          checksum: draft.checksum,
          purpose: draft.purpose,
          createdByUserId: draft.createdByUserId,
          createdAt: draft.createdAt
        },
        select: { id: true }
      })
      await recordAuditWith(db, {
        tenantId: draft.tenantId,
        actorId: draft.createdByUserId,
        action: 'MEDIA_UPLOADED',
        entityType: 'MediaAsset',
        entityId: asset.id,
        after: {
          storageKey: draft.storageKey,
          mimeType: draft.mimeType,
          sizeBytes: draft.sizeBytes,
          purpose: draft.purpose
        }
      })
      return { id: asset.id }
    }
  }
}
