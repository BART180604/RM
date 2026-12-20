import { fail } from '../../shared/errors/app-error'
import { normalizeText } from '../../shared/utils/contact'
import { findSiteTemplate } from './site.catalog'
import type {
  SiteConfigSnapshot,
  SiteContext,
  SiteDraft,
  SiteDraftInput
} from './site.types'

/** Un document de site reste une configuration, pas un dépôt de fichiers. */
export const MAX_SITE_DOCUMENT_BYTES = 256 * 1024

function assertIdentifier(value: string, label: string): string {
  const normalized = normalizeText(value)
  if (normalized === null || normalized.length > 64) {
    throw fail.validation(`${label} requis (64 caractères maximum)`)
  }
  return normalized
}

export function buildSiteDraft(
  input: SiteDraftInput,
  context: SiteContext,
  now = new Date()
): SiteDraft {
  if (
    input.document === null ||
    typeof input.document !== 'object' ||
    Array.isArray(input.document)
  ) {
    throw fail.validation('Le document du site doit être un objet JSON')
  }
  const size = Buffer.byteLength(JSON.stringify(input.document), 'utf8')
  if (size > MAX_SITE_DOCUMENT_BYTES) {
    throw fail.validation(
      `Document du site trop volumineux (${Math.round(MAX_SITE_DOCUMENT_BYTES / 1024)} Ko maximum)`
    )
  }
  const templateId = assertIdentifier(input.templateId, 'Modèle')
  const themeId = assertIdentifier(input.themeId, 'Thème')
  const template = findSiteTemplate(templateId)
  if (template === null) {
    throw fail.validation('Modèle de site inconnu')
  }
  if (!template.themes.includes(themeId)) {
    throw fail.validation('Thème incompatible avec ce modèle de site')
  }

  return {
    tenantId: context.tenantId,
    establishmentId: context.establishmentId,
    document: input.document,
    templateId,
    themeId,
    note: normalizeText(input.note) ?? '',
    createdByUserId: context.userId,
    createdAt: now
  }
}

export function assertPublishable(snapshot: SiteConfigSnapshot): void {
  if (snapshot.draft === null) {
    throw fail.transition('Aucun brouillon à publier')
  }
}
