import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { UnpublishedSite } from "@/features/site-config/components/site-notice";
import { SiteFrame } from "@/features/site-templates/components/site-frame";
import { ReservationForm } from "@/features/storefront/components/reservation-form";
import { resolvePublishedSite } from "@/features/storefront/services/site-context";
import { SiteSurface } from "@/features/site-themes/components/site-surface";
import { createReservationAction } from "./actions";

type SiteParams = { params: Promise<{ slug: string }> };

export const metadata: Metadata = {
  title: "Réserver une table",
};

export default async function SiteReservationRoute({ params }: SiteParams) {
  const { slug } = await params;
  const resolved = await resolvePublishedSite(slug);
  if (!resolved) {
    notFound();
  }
  if (!resolved.site) {
    return <UnpublishedSite tenantName={resolved.tenant.name} />;
  }

  const action = createReservationAction.bind(null, slug);

  return (
    <SiteSurface theme={resolved.site.theme}>
      <SiteFrame config={resolved.site.config} slug={slug}>
        <div className="site-cart">
          <h1 className="site-cart__title">Réserver une table</h1>
          <ReservationForm
            action={action}
            idempotencyKey={crypto.randomUUID()}
          />
        </div>
      </SiteFrame>
    </SiteSurface>
  );
}
