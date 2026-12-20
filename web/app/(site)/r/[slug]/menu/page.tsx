import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { UnpublishedSite } from "@/features/site-config/components/site-notice";
import { SiteFrame } from "@/features/site-templates/components/site-frame";
import { SiteCatalogPage } from "@/features/storefront/components/site-catalog-page";
import { buildPublicCatalog } from "@/features/storefront/services/catalog-rules";
import { getCatalogRepository } from "@/features/storefront/services/catalog-repository";
import { resolvePublishedSite } from "@/features/storefront/services/site-context";
import { SiteSurface } from "@/features/site-themes/components/site-surface";

type SiteParams = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: SiteParams): Promise<Metadata> {
  const { slug } = await params;
  const resolved = await resolvePublishedSite(slug);
  return {
    title: resolved ? `La carte · ${resolved.tenant.name}` : "Restaurant introuvable",
    robots: { index: false, follow: false },
  };
}

export default async function SiteMenuPage({ params }: SiteParams) {
  const { slug } = await params;
  const resolved = await resolvePublishedSite(slug);
  if (!resolved) {
    notFound();
  }
  if (!resolved.site) {
    return <UnpublishedSite tenantName={resolved.tenant.name} />;
  }

  const { config, theme } = resolved.site;
  const source = await getCatalogRepository().load({ tenantId: resolved.tenant.tenantId, slug });
  const catalog = buildPublicCatalog(source, {
    showUnavailable: config.menu.showUnavailable,
  });

  return (
    <SiteSurface theme={theme}>
      <SiteFrame config={config} slug={slug}>
        <SiteCatalogPage config={config} slug={slug} catalog={catalog} />
      </SiteFrame>
    </SiteSurface>
  );
}
