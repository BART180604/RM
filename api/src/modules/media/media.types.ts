export const MEDIA_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif'
] as const

export type MediaMimeType = (typeof MEDIA_MIME_TYPES)[number]

export interface MediaContext {
  tenantId: string
  userId: string
}

export interface MediaUploadInput {
  content: Buffer
  mimeType: string
  purpose: string | null
}

export interface MediaDraft {
  tenantId: string
  storageKey: string
  mimeType: MediaMimeType
  sizeBytes: number
  checksum: string
  purpose: string | null
  createdByUserId: string
  createdAt: Date
}

export interface MediaPersistencePort {
  create(draft: MediaDraft): Promise<{ id: string }>
}
