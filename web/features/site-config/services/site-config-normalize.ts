import { createDefaultSiteConfig } from "./site-config-defaults";
import { parseSiteConfig } from "./site-config.schema";
import {
  siteSectionIds,
  siteTemplateIds,
  siteThemeIds,
  typographyIds,
  type SiteConfig,
  type SiteSection,
  type SiteSectionId,
  type SiteSocialKey,
} from "../types/site-config.types";

const socialKeys: readonly SiteSocialKey[] = [
  "whatsapp",
  "instagram",
  "facebook",
  "tiktok",
  "website",
];

function asObject(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function pick<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

function text(value: unknown, fallback: string): string {
  return typeof value === "string" ? value.trim() : fallback;
}

function nullableText(value: unknown, fallback: string | null): string | null {
  if (value === null) return null;
  if (typeof value !== "string") return fallback;
  return value.trim().length === 0 ? null : value.trim();
}

function sections(value: unknown, base: readonly SiteSection[]): SiteSection[] {
  if (!Array.isArray(value)) return [...base];
  const seen = new Set<SiteSectionId>();
  const result: SiteSection[] = [];
  for (const raw of value) {
    const entry = asObject(raw);
    const id = entry?.id;
    if (
      typeof id !== "string" ||
      !siteSectionIds.includes(id as SiteSectionId) ||
      seen.has(id as SiteSectionId)
    ) {
      continue;
    }
    seen.add(id as SiteSectionId);
    const content = asObject(entry?.content);
    result.push({
      id: id as SiteSectionId,
      visible: entry?.visible === true,
      order: typeof entry?.order === "number" ? entry.order : result.length,
      ...(content
        ? {
            content: Object.fromEntries(
              Object.entries(content).filter(
                (pair): pair is [string, string] => typeof pair[1] === "string",
              ),
            ),
          }
        : {}),
    });
  }
  if (result.length === 0) return [...base];
  return result
    .sort((left, right) => left.order - right.order)
    .map((section, index) => ({ ...section, order: index }));
}

/**
 * Fusionne un document de site venu de l'API avec les valeurs par défaut du
 * client. Le document serveur reste la source des contenus, mais un champ
 * absent ou invalide ne casse jamais l'affichage public.
 */
export function normalizeSiteConfig(
  input: unknown,
  fallback: {
    tenantId: string;
    establishmentId: string | null;
    name: string;
    monogram: string;
  },
): SiteConfig {
  const base = createDefaultSiteConfig(fallback);
  const document = asObject(input);
  if (!document) return base;

  const identity = asObject(document.identity);
  const contact = asObject(identity?.contact);
  const socials = asObject(identity?.socials);
  const hero = asObject(document.hero);
  const theme = asObject(document.theme);
  const menu = asObject(document.menu);

  const name = text(identity?.name, base.identity.name);
  const monogram = text(identity?.monogram, base.identity.monogram).slice(0, 4);
  const merged: SiteConfig = {
    tenantId: fallback.tenantId,
    establishmentId: fallback.establishmentId,
    identity: {
      name: name.length >= 2 ? name : base.identity.name,
      tagline: text(identity?.tagline, ""),
      description: text(identity?.description, ""),
      logoPath: nullableText(identity?.logoPath, null),
      monogram: monogram.length > 0 ? monogram : base.identity.monogram,
      contact: {
        phone: nullableText(contact?.phone, null),
        email: nullableText(contact?.email, null),
        address: nullableText(contact?.address, null),
        city: nullableText(contact?.city, null),
      },
      socials: Object.fromEntries(
        socialKeys
          .map((key) => [key, socials?.[key]] as const)
          .filter((pair): pair is readonly [SiteSocialKey, string] => typeof pair[1] === "string")
          .map(([key, value]) => [key, value.slice(0, 160)]),
      ),
    },
    hero: {
      eyebrow: text(hero?.eyebrow, ""),
      title: text(hero?.title, base.hero.title) || base.hero.title,
      accent: text(hero?.accent, ""),
      description: text(hero?.description, ""),
      ctaLabel: text(hero?.ctaLabel, base.hero.ctaLabel),
      ctaHref: text(hero?.ctaHref, base.hero.ctaHref),
      imagePath: nullableText(hero?.imagePath, null),
    },
    templateId: pick(document.templateId, siteTemplateIds, base.templateId),
    theme: {
      themeId: pick(theme?.themeId, siteThemeIds, base.theme.themeId),
      darkThemeId:
        theme?.darkThemeId === null
          ? null
          : pick(theme?.darkThemeId, siteThemeIds, base.theme.darkThemeId ?? base.theme.themeId),
      followSystem:
        typeof theme?.followSystem === "boolean" ? theme.followSystem : base.theme.followSystem,
      typographyId: pick(theme?.typographyId, typographyIds, base.theme.typographyId),
      accentOverride:
        typeof theme?.accentOverride === "string" &&
        /^#[0-9a-fA-F]{6}$/.test(theme.accentOverride)
          ? theme.accentOverride
          : null,
    },
    sections: sections(document.sections, base.sections),
    featuredItemIds: Array.isArray(document.featuredItemIds)
      ? document.featuredItemIds
          .filter((value): value is string => typeof value === "string")
          .slice(0, 12)
      : [],
    menu: {
      showPrices:
        typeof menu?.showPrices === "boolean" ? menu.showPrices : base.menu.showPrices,
      showUnavailable:
        typeof menu?.showUnavailable === "boolean"
          ? menu.showUnavailable
          : base.menu.showUnavailable,
    },
  };

  try {
    return parseSiteConfig(merged);
  } catch {
    return base;
  }
}
