import type { SiteConfig, SiteSection, SiteSectionId } from "../../site-config/types/site-config.types";
import type { SiteNavigationLink } from "../types/site-template.types";

/**
 * Sections réellement affichables : visibles dans la configuration, gérées
 * par le template choisi, et triées par l'ordre décidé par l'exploitant.
 */
export function visibleSections(
  config: SiteConfig,
  supported: readonly SiteSectionId[],
): SiteSection[] {
  return config.sections
    .filter((section) => section.visible && supported.includes(section.id))
    .slice()
    .sort((left, right) => left.order - right.order);
}

/**
 * Navigation du site : ancres vers les sections de la page d'accueil tant que
 * les routes publiques du catalogue ne sont pas ouvertes (lot 3).
 */
export function storefrontNavigationLinks(slug: string): SiteNavigationLink[] {
  return [
    { label: "La maison", href: `/r/${slug}#maison` },
    { label: "La carte", href: `/r/${slug}/menu` },
    { label: "Réserver", href: `/r/${slug}/reservation` },
    { label: "Contact", href: `/r/${slug}#contact` },
    { label: "Panier", href: `/r/${slug}/panier` },
  ];
}
