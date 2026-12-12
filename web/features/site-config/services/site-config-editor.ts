import { parseSiteConfig } from "./site-config.schema";
import type {
  SiteConfig,
  SiteContact,
  SiteHero,
  SiteIdentity,
  SiteMenuDisplay,
  SiteSectionId,
  SiteSocialKey,
  SiteThemeSelection,
  TemplateId,
} from "../types/site-config.types";

export type SiteConfigPatch = {
  identity?: Partial<Omit<SiteIdentity, "contact" | "socials">> & {
    contact?: Partial<SiteContact>;
    socials?: Partial<Record<SiteSocialKey, string>>;
  };
  hero?: Partial<SiteHero>;
  theme?: Partial<SiteThemeSelection>;
  templateId?: TemplateId;
  menu?: Partial<SiteMenuDisplay>;
};

/**
 * Applique une modification partielle puis revalide immédiatement le document.
 * Le brouillon du builder n'est jamais enregistré invalide.
 */
export function applySiteConfigPatch(config: SiteConfig, patch: SiteConfigPatch): SiteConfig {
  const { contact, socials, ...identityFields } = patch.identity ?? {};

  return parseSiteConfig({
    ...config,
    identity: patch.identity
      ? {
          ...config.identity,
          ...identityFields,
          contact: contact
            ? { ...config.identity.contact, ...contact }
            : config.identity.contact,
          socials: socials
            ? { ...config.identity.socials, ...socials }
            : config.identity.socials,
        }
      : config.identity,
    hero: patch.hero ? { ...config.hero, ...patch.hero } : config.hero,
    theme: patch.theme ? { ...config.theme, ...patch.theme } : config.theme,
    menu: patch.menu ? { ...config.menu, ...patch.menu } : config.menu,
    templateId: patch.templateId ?? config.templateId,
  });
}

export function reorderSections(
  config: SiteConfig,
  orderedIds: readonly SiteSectionId[],
): SiteConfig {
  const existing = new Set(config.sections.map((section) => section.id));
  const complete =
    orderedIds.length === existing.size &&
    new Set(orderedIds).size === orderedIds.length &&
    orderedIds.every((id) => existing.has(id));
  if (!complete) {
    throw new Error("L'ordre des sections doit contenir chaque section une seule fois.");
  }
  return parseSiteConfig({
    ...config,
    sections: config.sections.map((section) => ({
      ...section,
      order: orderedIds.indexOf(section.id),
    })),
  });
}

/** Champs de contenu réellement utilisés par le template Luxury Dining. */
export const editableSectionFields: Partial<
  Record<SiteSectionId, readonly ("title" | "text")[]>
> = {
  about: ["title", "text"],
  "menu-preview": ["title", "text"],
  hours: ["title"],
  contact: ["title"],
  "order-cta": ["title", "text"],
};

export function setSectionContent(
  config: SiteConfig,
  sectionId: SiteSectionId,
  content: Record<string, string | null>,
): SiteConfig {
  return parseSiteConfig({
    ...config,
    sections: config.sections.map((section) => {
      if (section.id !== sectionId) {
        return section;
      }
      const next: Record<string, string> = { ...(section.content ?? {}) };
      for (const [key, value] of Object.entries(content)) {
        const trimmed = value?.trim() ?? "";
        if (trimmed.length === 0) {
          delete next[key];
        } else {
          next[key] = trimmed;
        }
      }
      return {
        ...section,
        content: Object.keys(next).length > 0 ? next : undefined,
      };
    }),
  });
}

export function setSectionVisibility(
  config: SiteConfig,
  sectionId: SiteSectionId,
  visible?: boolean,
): SiteConfig {
  return parseSiteConfig({
    ...config,
    sections: config.sections.map((section) =>
      section.id === sectionId
        ? { ...section, visible: visible ?? !section.visible }
        : section,
    ),
  });
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Ce qui doit être vrai avant de rendre un site public.
 * Ne remplace pas la validation du schéma : il la complète.
 */
export function publishReadiness(config: SiteConfig): { ready: boolean; issues: string[] } {
  const issues: string[] = [];
  if (config.identity.name.trim().length < 2) {
    issues.push("Renseignez le nom du restaurant.");
  }
  if (config.hero.title.trim().length === 0) {
    issues.push("Le hero doit avoir un titre.");
  }
  if (!config.sections.some((section) => section.visible)) {
    issues.push("Affichez au moins une section.");
  }
  if (!config.identity.contact.phone && !config.identity.contact.email) {
    issues.push("Ajoutez au moins un téléphone ou un e-mail de contact.");
  }
  for (const [key, value] of Object.entries(config.identity.socials)) {
    if (value && !isHttpUrl(value)) {
      issues.push(`Le lien ${key} doit commencer par http(s)://.`);
    }
  }
  return { ready: issues.length === 0, issues };
}
