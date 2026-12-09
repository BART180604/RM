import type { ReactNode } from "react";
import type { SiteConfig } from "../../site-config/types/site-config.types";
import { storefrontNavigationLinks } from "../services/site-sections";
import { resolveTemplate } from "../services/template-registry";

/**
 * Chrome commun des pages clientes : navigation du template + contenu.
 * Les pages (accueil, carte, fiche plat) partagent ainsi la même navigation.
 */
export function SiteFrame({
  config,
  slug,
  children,
}: {
  config: SiteConfig;
  slug: string;
  children: ReactNode;
}) {
  const template = resolveTemplate(config.templateId);
  const Navigation = template.components.Navigation;

  return (
    <>
      <Navigation
        identity={config.identity}
        links={storefrontNavigationLinks(slug)}
        ctaHref={`/r/${slug}/menu`}
        ctaLabel="Voir la carte"
      />
      <main id="contenu">{children}</main>
    </>
  );
}
