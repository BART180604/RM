import { normalizeSiteConfig } from "../../site-config/services/site-config-normalize";
import type { SiteConfig } from "../../site-config/types/site-config.types";
import { resolveSiteTheme } from "../../site-themes/services/site-theme";
import type { SiteTheme } from "../../site-themes/types/site-theme.types";
import type { TenantRecord } from "../../tenants/types/tenants.types";
import { publicApiUrl } from "./public-api";

export type ResolvedSite = {
  tenant: TenantRecord;
  site: { config: SiteConfig; theme: SiteTheme } | null;
};

type PublicSitePayload = {
  tenantId: string;
  establishmentId: string | null;
  tenantName: string;
  tenantSlug: string;
  templateId: string;
  themeId: string;
  document: unknown;
  publishedAt: string;
};

type RemoteResult =
  | { kind: "ok"; site: PublicSitePayload }
  | { kind: "not-found" }
  | { kind: "unavailable" };

function asObject(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function monogram(name: string): string {
  const letters = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
  return letters || "RM";
}

/** La version publiée fait foi pour le modèle et le thème, même si le document est partiel. */
function withVersionMetadata(
  document: unknown,
  templateId: string,
  themeId: string,
): unknown {
  const base = asObject(document) ?? {};
  const theme = asObject(base.theme) ?? {};
  return { ...base, templateId, theme: { ...theme, themeId } };
}

async function fetchPublicSite(slug: string): Promise<RemoteResult> {
  try {
    const response = await fetch(
      `${publicApiUrl()}/site/public/${encodeURIComponent(slug)}`,
      { cache: "no-store" },
    );
    if (response.status === 404) {
      return { kind: "not-found" };
    }
    if (!response.ok) {
      return { kind: "unavailable" };
    }
    const data = (await response.json()) as Partial<PublicSitePayload>;
    if (
      typeof data.tenantId !== "string" ||
      typeof data.tenantName !== "string" ||
      typeof data.tenantSlug !== "string" ||
      typeof data.templateId !== "string" ||
      typeof data.themeId !== "string"
    ) {
      return { kind: "unavailable" };
    }
    return {
      kind: "ok",
      site: {
        tenantId: data.tenantId,
        establishmentId:
          typeof data.establishmentId === "string" ? data.establishmentId : null,
        tenantName: data.tenantName,
        tenantSlug: data.tenantSlug,
        templateId: data.templateId,
        themeId: data.themeId,
        document: data.document,
        publishedAt: typeof data.publishedAt === "string" ? data.publishedAt : "",
      },
    };
  } catch {
    return { kind: "unavailable" };
  }
}

/**
 * Résolution serveur du site public : l'API est la seule source de vérité.
 * Aucun repli silencieux sur les données de démonstration : si le service
 * ne répond pas, l'erreur est visible.
 */
export async function resolvePublishedSite(slug: string): Promise<ResolvedSite | null> {
  const remote = await fetchPublicSite(slug);
  if (remote.kind === "not-found") {
    return null;
  }
  if (remote.kind === "unavailable") {
    throw new Error("Le service du site est indisponible.");
  }

  const site = remote.site;
  const tenant: TenantRecord = {
    tenantId: site.tenantId,
    slug: site.tenantSlug,
    name: site.tenantName,
    monogram: monogram(site.tenantName),
    mainEstablishmentId: site.establishmentId,
  };
  const config = normalizeSiteConfig(
    withVersionMetadata(site.document, site.templateId, site.themeId),
    {
      tenantId: tenant.tenantId,
      establishmentId: tenant.mainEstablishmentId,
      name: tenant.name,
      monogram: tenant.monogram,
    },
  );
  return {
    tenant,
    site: {
      config,
      theme: resolveSiteTheme(
        config.theme.themeId,
        config.theme.typographyId,
        config.theme.accentOverride,
      ),
    },
  };
}
