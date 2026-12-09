import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { UnpublishedSite } from "@/features/site-config/components/site-notice";
import { SiteRenderer } from "@/features/site-templates/components/site-renderer";
import { resolvePublishedSite } from "@/features/storefront/services/site-context";
import { SiteSurface } from "@/features/site-themes/components/site-surface";

type SiteParams = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: SiteParams): Promise<Metadata> {
  const { slug } = await params;
  const resolved = await resolvePublishedSite(slug);
  return {
    title: resolved ? resolved.tenant.name : "Restaurant introuvable",
    robots: { index: false, follow: false },
  };
}

/**
 * Page publique : ne lit QUE la version publiée.
 * Un brouillon n'est jamais servi ici, même s'il existe.
 */
export default async function SiteHomePage({ params }: SiteParams) {
  const { slug } = await params;
  const resolved = await resolvePublishedSite(slug);
  if (!resolved) {
    notFound();
  }
  if (!resolved.site) {
    return <UnpublishedSite tenantName={resolved.tenant.name} />;
  }

  return (
    <SiteSurface theme={resolved.site.theme}>
      <SiteRenderer config={resolved.site.config} slug={slug} />
    </SiteSurface>
  );
}
