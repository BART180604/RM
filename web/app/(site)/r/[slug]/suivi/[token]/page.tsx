import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSiteConfigRepository } from "@/features/site-config/services/site-config-repository.factory";
import { SiteNotice } from "@/features/site-config/components/site-notice";
import { SiteFrame } from "@/features/site-templates/components/site-frame";
import { SiteTracking } from "@/features/storefront/components/site-tracking";
import { getOrderRepository } from "@/features/storefront/services/order-repository";
import { isTrackingExpired } from "@/features/storefront/services/order-rules";
import { resolveSiteTheme } from "@/features/site-themes/services/site-theme";
import { SiteSurface } from "@/features/site-themes/components/site-surface";
import { resolveTenantBySlug } from "@/features/tenants/services/tenants.service";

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
  const tenant = await resolveTenantBySlug(slug);
  if (!tenant) {
    notFound();
  }
  const order = await getOrderRepository().findByTrackingToken(tenant.tenantId, token);
  if (!order) {
    notFound();
  }

  const published = await getSiteConfigRepository().getPublished(tenant.tenantId);
  const config = published?.document ?? null;
  const theme = config
    ? resolveSiteTheme(config.theme.themeId, config.theme.typographyId, config.theme.accentOverride)
    : resolveSiteTheme("pure-white-gold", "instrument-dm");

  if (isTrackingExpired(order)) {
    return (
      <SiteSurface theme={theme}>
        <SiteNotice
          eyebrow="Suivi de commande"
          title="Ce lien de suivi a expiré."
          text="Pour des raisons de confidentialité, un lien de suivi ne reste valable qu'un temps limité. Demandez un nouveau lien à la maison."
        />
      </SiteSurface>
    );
  }

  return (
    <SiteSurface theme={theme}>
      {config ? (
        <SiteFrame config={config} slug={slug}>
          <SiteTracking order={order} slug={slug} />
        </SiteFrame>
      ) : (
        <main id="contenu">
          <SiteTracking order={order} slug={slug} />
        </main>
      )}
    </SiteSurface>
  );
}
