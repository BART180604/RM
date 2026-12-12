import {
  defaultSectionOrder,
  type SiteConfig,
  type SiteSectionId,
} from "../types/site-config.types";

const visibleByDefault: readonly SiteSectionId[] = [
  "hero",
  "about",
  "featured",
  "menu-preview",
  "contact",
];

export function createDefaultSiteConfig(input: {
  tenantId: string;
  establishmentId: string | null;
  name: string;
  monogram: string;
}): SiteConfig {
  return {
    tenantId: input.tenantId,
    establishmentId: input.establishmentId,
    identity: {
      name: input.name,
      tagline: "",
      description: "",
      logoPath: null,
      monogram: input.monogram,
      contact: { phone: null, email: null, address: null, city: null },
      socials: {},
    },
    hero: {
      eyebrow: "Notre carte",
      title: input.name,
      accent: "",
      description: "",
      ctaLabel: "Voir la carte",
      ctaHref: "#carte",
      imagePath: null,
    },
    templateId: "luxury-dining",
    theme: {
      themeId: "pure-white-gold",
      darkThemeId: "obsidian-champagne",
      followSystem: true,
      typographyId: "instrument-dm",
      accentOverride: null,
    },
    sections: defaultSectionOrder.map((id, index) => ({
      id,
      visible: visibleByDefault.includes(id),
      order: index,
    })),
    featuredItemIds: [],
    menu: { showPrices: true, showUnavailable: true },
  };
}
