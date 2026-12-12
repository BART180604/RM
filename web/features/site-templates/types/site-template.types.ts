import type { ComponentType, ReactNode } from "react";
import type {
  SiteConfig,
  SiteHero,
  SiteIdentity,
  SiteSection,
  SiteSectionId,
  TemplateId,
} from "../../site-config/types/site-config.types";

export type SiteNavigationLink = {
  label: string;
  href: string;
};

export type SiteHeroProps = {
  identity: SiteIdentity;
  hero: SiteHero;
  menuHref: string;
};

export type SiteNavigationProps = {
  identity: SiteIdentity;
  links: readonly SiteNavigationLink[];
  ctaHref: string;
  ctaLabel: string;
  themeControl?: ReactNode;
};

export type SiteSectionProps = {
  section: SiteSection;
  config: SiteConfig;
  slug: string;
};

export type TemplateDefinition = {
  id: TemplateId;
  label: string;
  description: string;
  supportedSections: readonly SiteSectionId[];
  components: {
    Hero: ComponentType<SiteHeroProps>;
    Navigation: ComponentType<SiteNavigationProps>;
    Section: ComponentType<SiteSectionProps>;
  };
};
