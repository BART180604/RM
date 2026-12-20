import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { UnpublishedSite } from "@/features/site-config/components/site-notice";
import { SiteFrame } from "@/features/site-templates/components/site-frame";
import { SiteCartPage } from "@/features/storefront/components/site-cart-page";
import { buildPublicCatalog } from "@/features/storefront/services/catalog-rules";
import { getCatalogRepository } from "@/features/storefront/services/catalog-repository";
import { resolvePublishedSite } from "@/features/storefront/services/site-context";
import { SiteSurface } from "@/features/site-themes/components/site-surface";

type SiteParams = { params: Promise<{ slug: string }> };

export const metadata: Metadata = {
  title: "Panier",
  robots: { index: false, follow: false },
};

export default async function SiteCartRoute({ params }: SiteParams) {
  const { slug } = await params;
  const resolved = await resolvePublishedSite(slug);
  if (!resolved) {
    notFound();
  }
  if (!resolved.site) {
    return <UnpublishedSite tenantName={resolved.tenant.name} />;
  }

  const source = await getCatalogRepository().load({ tenantId: resolved.tenant.tenantId, slug });
  const catalog = buildPublicCatalog(source, {
    showUnavailable: resolved.site.config.menu.showUnavailable,
  });

  return (
    <SiteSurface theme={resolved.site.theme}>
      <SiteFrame config={resolved.site.config} slug={slug}>
        <SiteCartPage
          slug={slug}
          catalogItems={catalog.categories.flatMap((category) => category.items)}
        />
      </SiteFrame>
    </SiteSurface>
  );
}
