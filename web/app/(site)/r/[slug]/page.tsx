import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { UnpublishedSite } from "@/features/site-config/components/site-notice";
import { SiteRenderer } from "@/features/site-templates/components/site-renderer";
import {
  buildRestaurantJsonLd,
  serializeJsonLd,
} from "@/features/storefront/services/site-seo";
import { resolvePublishedSite } from "@/features/storefront/services/site-context";
import { SiteSurface } from "@/features/site-themes/components/site-surface";

type SiteParams = { params: Promise<{ slug: string }> };

async function publicBaseUrl(): Promise<string> {
  const store = await headers();
  const host = store.get("host") ?? "localhost:3000";
  const forwarded = store.get("x-forwarded-proto");
  const protocol =
    forwarded ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${protocol}://${host}`;
}

export async function generateMetadata({ params }: SiteParams): Promise<Metadata> {
  const { slug } = await params;
  const resolved = await resolvePublishedSite(slug);
  if (!resolved || !resolved.site) {
    return {
      title: resolved?.tenant.name ?? "Restaurant introuvable",
      robots: { index: false, follow: false },
    };
  }
  const identity = resolved.site.config.identity;
  const title = identity.name || resolved.tenant.name;
  const description = identity.description || identity.tagline || undefined;
  const canonical = `${await publicBaseUrl()}/r/${slug}`;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: { title, description, url: canonical, type: "website" },
    robots: { index: true, follow: true },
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

  const baseUrl = await publicBaseUrl();
  const jsonLd = buildRestaurantJsonLd(
    resolved.site.config,
    resolved.tenant.name,
    slug,
    baseUrl,
  );

  return (
    <SiteSurface theme={resolved.site.theme}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <SiteRenderer config={resolved.site.config} slug={slug} />
    </SiteSurface>
  );
}
