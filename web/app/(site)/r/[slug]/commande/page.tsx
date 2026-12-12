import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { UnpublishedSite } from "@/features/site-config/components/site-notice";
import { SiteFrame } from "@/features/site-templates/components/site-frame";
import { CheckoutForm } from "@/features/storefront/components/checkout-form";
import { resolvePublishedSite } from "@/features/storefront/services/site-context";
import { SiteSurface } from "@/features/site-themes/components/site-surface";
import { createOrderAction } from "./actions";

type SiteParams = { params: Promise<{ slug: string }> };

export const metadata: Metadata = {
  title: "Finaliser la commande",
  robots: { index: false, follow: false },
};

export default async function SiteCheckoutRoute({ params }: SiteParams) {
  const { slug } = await params;
  const resolved = await resolvePublishedSite(slug);
  if (!resolved) {
    notFound();
  }
  if (!resolved.site) {
    return <UnpublishedSite tenantName={resolved.tenant.name} />;
  }

  const action = createOrderAction.bind(null, slug);

  return (
    <SiteSurface theme={resolved.site.theme}>
      <SiteFrame config={resolved.site.config} slug={slug}>
        <div className="site-cart">
          <h1 className="site-cart__title">Finaliser la commande</h1>
          <CheckoutForm slug={slug} action={action} idempotencyKey={crypto.randomUUID()} />
        </div>
      </SiteFrame>
    </SiteSurface>
  );
}
