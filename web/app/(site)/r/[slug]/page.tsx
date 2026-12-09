import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteNotice } from "@/features/site-config/components/site-notice";
import { SiteRenderer } from "@/features/site-templates/components/site-renderer";
import { getSiteConfigRepository } from "@/features/site-config/services/site-config-repository.factory";
import { SiteSurface } from "@/features/site-themes/components/site-surface";
import { resolveSiteTheme } from "@/features/site-themes/services/site-theme";
import { resolveTenantBySlug } from "@/features/tenants/services/tenants.service";

type SiteParams = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: SiteParams): Promise<Metadata> {
  const { slug } = await params;
  const tenant = await resolveTenantBySlug(slug);
  return {
    title: tenant ? tenant.name : "Restaurant introuvable",
    robots: { index: false, follow: false },
  };
}

/**
 * Page publique : ne lit QUE la version publiée.
 * Un brouillon n'est jamais servi ici, même s'il existe.
 */
export default async function SiteHomePage({ params }: SiteParams) {
  const { slug } = await params;
  const tenant = await resolveTenantBySlug(slug);
  if (!tenant) {
    notFound();
  }

  const published = await getSiteConfigRepository().getPublished(tenant.tenantId);
  if (!published) {
    const fallbackTheme = resolveSiteTheme("pure-white-gold", "instrument-dm");
    return (
      <SiteSurface theme={fallbackTheme}>
        <SiteNotice
          eyebrow={tenant.name}
          title="Le site de ce restaurant n'est pas encore publié."
          text="La carte en ligne ouvrira après publication par l'équipe du restaurant. Aucune version de travail n'est visible par le public."
        />
      </SiteSurface>
    );
  }

  const config = published.document;
  const siteTheme = resolveSiteTheme(config.theme.themeId, config.theme.typographyId);

  return (
    <SiteSurface theme={siteTheme}>
      <SiteRenderer config={config} />
    </SiteSurface>
  );
}
