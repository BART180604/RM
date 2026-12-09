import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { SiteNotice, SitePreview } from "@/features/site-config/components/site-preview";
import { getSiteConfigRepository } from "@/features/site-config/services/site-config-repository.factory";
import { SiteSurface } from "@/features/site-themes/components/site-surface";
import { resolveSiteTheme } from "@/features/site-themes/services/site-theme";
import {
  canManageTenant,
  readManagementSession,
} from "@/features/tenants/services/management-session";
import { resolveTenantBySlug } from "@/features/tenants/services/tenants.service";

type SiteParams = { params: Promise<{ slug: string }> };

export const metadata: Metadata = {
  title: "Aperçu du site · RestauManager",
  robots: { index: false, follow: false },
};

/**
 * Aperçu privé : lit le brouillon, même sans version publiée.
 * L'accès exige une session de gestion autorisée sur ce restaurant ;
 * le visiteur public est renvoyé vers la connexion et ne voit jamais le brouillon.
 */
export default async function SitePreviewPage({ params }: SiteParams) {
  const { slug } = await params;
  const tenant = await resolveTenantBySlug(slug);
  if (!tenant) {
    notFound();
  }

  const session = await readManagementSession();
  if (!canManageTenant(session, tenant.tenantId)) {
    redirect(`/connexion?suite=${encodeURIComponent(`/r/${slug}/apercu`)}`);
  }

  const draft = await getSiteConfigRepository().getDraft(tenant.tenantId);
  if (!draft) {
    const fallbackTheme = resolveSiteTheme("pure-white-gold", "instrument-dm");
    return (
      <SiteSurface theme={fallbackTheme}>
        <SiteNotice
          eyebrow={tenant.name}
          title="Aucun brouillon pour ce restaurant."
          text="Le site n'a pas encore de version de travail. Publiez ou enregistrez une configuration depuis le back-office."
          actionHref={`/r/${slug}`}
          actionLabel="Voir la version publique"
        />
      </SiteSurface>
    );
  }

  const config = draft.document;
  const siteTheme = resolveSiteTheme(config.theme.themeId, config.theme.typographyId);

  return (
    <SiteSurface theme={siteTheme}>
      <SitePreview
        config={config}
        themeLabel={siteTheme.theme.label}
        typographyLabel={siteTheme.typography.label}
        variant="preview"
        publicHref={`/r/${slug}`}
      />
    </SiteSurface>
  );
}
