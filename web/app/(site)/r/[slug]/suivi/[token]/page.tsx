import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteFrame } from "@/features/site-templates/components/site-frame";
import { SiteTrackingLive } from "@/features/storefront/components/site-tracking";
import { fetchPublicOrder } from "@/features/storefront/services/public-order-api";
import { resolvePublishedSite } from "@/features/storefront/services/site-context";
import { SiteSurface } from "@/features/site-themes/components/site-surface";

type TrackingParams = { params: Promise<{ slug: string; token: string }> };

export const metadata: Metadata = {
  title: "Suivi de commande",
  robots: { index: false, follow: false },
};

/**
 * Suivi public : accessible uniquement par jeton, dans le périmètre du tenant.
 * Un identifiant de commande seul ne suffit jamais.
 */
export default async function SiteTrackingRoute({ params }: TrackingParams) {
  const { slug, token } = await params;
  const resolved = await resolvePublishedSite(slug);
  if (!resolved) {
    notFound();
  }
  const order = await fetchPublicOrder(slug, token);
  if (!order) {
    notFound();
  }

  if (!resolved.site) {
    return (
      <main id="contenu" className="site-tenant">
        <SiteTrackingLive order={order} slug={slug} />
      </main>
    );
  }

  return (
    <SiteSurface theme={resolved.site.theme}>
      <SiteFrame config={resolved.site.config} slug={slug}>
        <SiteTrackingLive order={order} slug={slug} />
      </SiteFrame>
    </SiteSurface>
  );
}
