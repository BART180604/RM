import { getSiteConfigRepository } from "../../site-config/services/site-config-repository.factory";
import type { SiteConfig } from "../../site-config/types/site-config.types";
import { resolveSiteTheme } from "../../site-themes/services/site-theme";
import type { SiteTheme } from "../../site-themes/types/site-theme.types";
import { resolveTenantBySlug } from "../../tenants/services/tenants.service";
import type { TenantRecord } from "../../tenants/types/tenants.types";

export type ResolvedSite = {
  tenant: TenantRecord;
  site: { config: SiteConfig; theme: SiteTheme } | null;
};

/**
 * Résolution serveur du site public : le tenant vient du slug d'URL,
 * la configuration de la version publiée. Un brouillon n'entre jamais ici.
 */
export async function resolvePublishedSite(slug: string): Promise<ResolvedSite | null> {
  const tenant = await resolveTenantBySlug(slug);
  if (!tenant) {
    return null;
  }
  const published = await getSiteConfigRepository().getPublished(tenant.tenantId);
  if (!published) {
    return { tenant, site: null };
  }
  const config = published.document;
  return {
    tenant,
    site: {
      config,
      theme: resolveSiteTheme(config.theme.themeId, config.theme.typographyId, config.theme.accentOverride),
    },
  };
}
