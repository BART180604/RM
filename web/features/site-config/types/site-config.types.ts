/**
 * Vocabulaire du document de site public.
 * Les identifiants de template, de thème et de typographie sont validés ici ;
 * leurs implémentations vivent dans `site-templates` et `site-themes`.
 */
export const siteTemplateIds = ["luxury-dining"] as const;
export type TemplateId = (typeof siteTemplateIds)[number];

export const siteThemeIds = ["pure-white-gold", "obsidian-champagne"] as const;
export type ThemeId = (typeof siteThemeIds)[number];

export const typographyIds = ["instrument-dm", "georgia-dm", "palatino-dm"] as const;
export type TypographyId = (typeof typographyIds)[number];

export const siteSectionIds = [
  "hero",
  "about",
  "featured",
  "menu-preview",
  "gallery",
  "hours",
  "contact",
  "order-cta",
] as const;
export type SiteSectionId = (typeof siteSectionIds)[number];

export const defaultSectionOrder: readonly SiteSectionId[] = siteSectionIds;

export type SiteSocialKey = "whatsapp" | "instagram" | "facebook" | "tiktok" | "website";

export type SiteContact = {
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
};

export type SiteIdentity = {
  name: string;
  tagline: string;
  description: string;
  logoPath: string | null;
  monogram: string;
  contact: SiteContact;
  socials: Partial<Record<SiteSocialKey, string>>;
};

export type SiteHero = {
  eyebrow: string;
  title: string;
  accent: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
  imagePath: string | null;
};

export type SiteSection = {
  id: SiteSectionId;
  visible: boolean;
  order: number;
  content?: Record<string, string>;
};

export type SiteThemeSelection = {
  themeId: ThemeId;
  darkThemeId: ThemeId | null;
  followSystem: boolean;
  typographyId: TypographyId;
  /** Accent propre au restaurant, en complément du thème. */
  accentOverride: string | null;
};

export type SiteMenuDisplay = {
  showPrices: boolean;
  showUnavailable: boolean;
};

/**
 * Configuration d'un site public. `establishmentId` désigne l'établissement
 * principal en V1 ; la clé de persistance reste le tenant pour l'instant, et
 * deviendra (tenant, établissement) quand plusieurs sites seront gérés.
 */
export type SiteConfig = {
  tenantId: string;
  establishmentId: string | null;
  identity: SiteIdentity;
  hero: SiteHero;
  templateId: TemplateId;
  theme: SiteThemeSelection;
  sections: SiteSection[];
  featuredItemIds: string[];
  menu: SiteMenuDisplay;
};

export type SiteConfigStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export type SiteConfigVersion = {
  id: string;
  siteConfigId: string;
  document: SiteConfig;
  status: SiteConfigStatus;
  note: string;
  createdByUserId: string | null;
  createdAt: string;
};
