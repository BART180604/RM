import type { SiteConfig } from "../../site-config/types/site-config.types";

function absolute(baseUrl: string, path: string): string {
  return `${baseUrl.replace(/\/$/, "")}${path.startsWith("/") ? path : `/${path}`}`;
}

function publicImage(baseUrl: string, path: string | null): string | undefined {
  if (!path || (!path.startsWith("/") && !path.startsWith("http"))) {
    return undefined;
  }
  return path.startsWith("http") ? path : absolute(baseUrl, path);
}

/**
 * Données structurées Restaurant pour Google. Aucune note ni avis inventé :
 * seules les informations réellement publiées par le restaurant sortent.
 */
export function buildRestaurantJsonLd(
  config: SiteConfig,
  tenantName: string,
  slug: string,
  baseUrl: string,
): Record<string, unknown> {
  const { identity } = config;
  const socials = Object.values(identity.socials).filter(
    (value): value is string => typeof value === "string" && value.length > 0,
  );
  return {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: identity.name || tenantName,
    description: identity.description || identity.tagline || undefined,
    url: absolute(baseUrl, `/r/${slug}`),
    telephone: identity.contact.phone ?? undefined,
    email: identity.contact.email ?? undefined,
    image: publicImage(baseUrl, identity.logoPath),
    address: identity.contact.address
      ? {
          "@type": "PostalAddress",
          streetAddress: identity.contact.address,
          addressLocality: identity.contact.city ?? undefined,
        }
      : undefined,
    hasMenu: absolute(baseUrl, `/r/${slug}/menu`),
    acceptsReservations: absolute(baseUrl, `/r/${slug}/reservation`),
    sameAs: socials.length > 0 ? socials : undefined,
  };
}

/** Sérialisation sûre pour un <script type="application/ld+json">. */
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
