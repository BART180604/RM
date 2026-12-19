import { createHash } from 'node:crypto'
import { fail } from '../../shared/errors/app-error'
import {
  MEDIA_MIME_TYPES,
  type MediaContext,
  type MediaDraft,
  type MediaMimeType,
  type MediaUploadInput
} from './media.types'

const EXTENSIONS: Record<MediaMimeType, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif'
}

export function mediaExtension(mimeType: string): string | null {
  const normalized = mimeType.split(';')[0]?.trim().toLowerCase() ?? ''
  return MEDIA_MIME_TYPES.includes(normalized as MediaMimeType)
    ? EXTENSIONS[normalized as MediaMimeType]
    : null
}

export function formatMaxMediaSize(maxBytes: number): string {
  if (maxBytes >= 1024 * 1024) {
    return `${Math.round((maxBytes / (1024 * 1024)) * 10) / 10} Mo`
  }
  return `${Math.ceil(maxBytes / 1024)} Ko`
}

/**
 * Valide le type et la taille avant tout envoi au stockage, puis prépare la
 * ligne MediaAsset. La clé est préfixée par le tenant, jamais fournie par le client.
 */
export function buildMediaDraft(
  input: MediaUploadInput,
  context: MediaContext,
  mediaId: string,
  maxBytes: number,
  now = new Date()
): MediaDraft {
  const mimeType = input.mimeType.split(';')[0]?.trim().toLowerCase() ?? ''
  const extension = mediaExtension(mimeType)
  if (extension === null) {
    throw fail.validation('Format accepté : JPEG, PNG, WebP ou AVIF')
  }
  if (input.content.length === 0) {
    throw fail.validation('Le fichier est vide')
  }
  if (input.content.length > maxBytes) {
    throw fail.validation(`Fichier trop volumineux (${formatMaxMediaSize(maxBytes)} maximum)`)
  }

  return {
    tenantId: context.tenantId,
    storageKey: `tenants/${context.tenantId}/site/${mediaId}.${extension}`,
    mimeType: mimeType as MediaMimeType,
    sizeBytes: input.content.length,
    checksum: createHash('sha256').update(input.content).digest('hex'),
    purpose: input.purpose,
    createdByUserId: context.userId,
    createdAt: now
  }
}
