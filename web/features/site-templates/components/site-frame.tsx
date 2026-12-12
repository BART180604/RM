import type { ReactNode } from "react";
import type { SiteConfig } from "../../site-config/types/site-config.types";
import { storefrontNavigationLinks } from "../services/site-sections";
import { resolveTemplate } from "../services/template-registry";
import { SiteThemeToggle } from "../../site-themes/components/site-theme-toggle";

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
  const configuredTheme = config.theme.themeId;
  const darkTheme = config.theme.darkThemeId;

  return (
    <>
      <Navigation
        identity={config.identity}
        links={storefrontNavigationLinks(slug)}
        ctaHref={`/r/${slug}/menu`}
        ctaLabel="Voir la carte"
        themeControl={
          darkTheme ? (
            <SiteThemeToggle
              slug={slug}
              themeId={configuredTheme}
              darkThemeId={darkTheme}
              typographyId={config.theme.typographyId}
              accentOverride={config.theme.accentOverride}
              initialAppearance={configuredTheme === "obsidian-champagne" ? "dark" : "light"}
            />
          ) : null
        }
      />
      <main id="contenu">{children}</main>
    </>
  );
}
