import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { UnpublishedSite } from "@/features/site-config/components/site-notice";
import { SiteFrame } from "@/features/site-templates/components/site-frame";
import { SiteDishDetail } from "@/features/storefront/components/site-dish-detail";
import { buildPublicCatalog, findPublicItem } from "@/features/storefront/services/catalog-rules";
import { getCatalogRepository } from "@/features/storefront/services/catalog-repository";
import { resolvePublishedSite } from "@/features/storefront/services/site-context";
import { SiteSurface } from "@/features/site-themes/components/site-surface";

type DishParams = { params: Promise<{ slug: string; itemId: string }> };

export async function generateMetadata({ params }: DishParams): Promise<Metadata> {
  const { slug, itemId } = await params;
  const resolved = await resolvePublishedSite(slug);
  if (!resolved?.site) {
    return { title: resolved ? resolved.tenant.name : "Restaurant introuvable" };
  }
  const source = await getCatalogRepository().load({ tenantId: resolved.tenant.tenantId, slug });
  const catalog = buildPublicCatalog(source, {
    showUnavailable: resolved.site.config.menu.showUnavailable,
  });
  const item = findPublicItem(catalog, itemId);
  return {
    title: item ? `${item.name} · ${resolved.tenant.name}` : "Plat introuvable",
    robots: { index: false, follow: false },
  };
}

export default async function SiteDishPage({ params }: DishParams) {
  const { slug, itemId } = await params;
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
  const item = findPublicItem(catalog, itemId);
  if (!item) {
    notFound();
  }

  return (
    <SiteSurface theme={theme}>
      <SiteFrame config={config} slug={slug}>
        <SiteDishDetail config={config} slug={slug} item={item} />
      </SiteFrame>
    </SiteSurface>
  );
}
