export const SITE_VERSION_STATES = ['DRAFT', 'PUBLISHED', 'ARCHIVED'] as const
export type SiteVersionState = (typeof SITE_VERSION_STATES)[number]

export interface SiteContext {
  tenantId: string
  establishmentId: string
  userId: string
}

export interface SiteDraftInput {
  document: Record<string, unknown>
  templateId: string
  themeId: string
  note?: string
}

export interface SiteDraft {
  tenantId: string
  establishmentId: string
  document: Record<string, unknown>
  templateId: string
  themeId: string
  note: string
  createdByUserId: string
  createdAt: Date
}

export interface SiteVersionRecord {
  id: string
  status: SiteVersionState
  templateId: string
  themeId: string
  note: string
  document: unknown
  createdByUserId: string | null
  createdAt: Date
}

export interface SiteConfigSnapshot {
  draft: SiteVersionRecord | null
  published: SiteVersionRecord | null
}

export interface PublicSiteConfig {
  tenantId: string
  establishmentId: string | null
  tenantName: string
  tenantSlug: string
  templateId: string
  themeId: string
  document: unknown
  publishedAt: Date
}

export interface PublicMenu {
  tenantName: string
  tenantSlug: string
  currency: string
  categories: Array<{
    id: string
    name: string
    items: Array<{
      id: string
      name: string
      description: string | null
      priceCents: number
      photoUrl: string | null
      allergens: string | null
      prepMinutes: number
      available: boolean
      availabilityReason: string | null
      modifierGroups: Array<{
        id: string
        name: string
        isRequired: boolean
        minSelections: number
        maxSelections: number
        options: Array<{
          id: string
          name: string
          priceDeltaCents: number
          isAvailable: boolean
        }>
      }>
    }>
  }>
}

export interface SitePersistencePort {
  saveDraft(draft: SiteDraft): Promise<{ versionId: string }>
  publish(
    tenantId: string,
    establishmentId: string,
    actorId: string,
    now: Date
  ): Promise<{ versionId: string }>
}
