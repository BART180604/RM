import type { SiteConfig } from "../../site-config/types/site-config.types";
import { resolveTemplate } from "../services/template-registry";
import { storefrontNavigationLinks, visibleSections } from "../services/site-sections";

/**
 * Compose une page cliente : le template fournit les composants,
 * la configuration fournit le contenu, l'ordre et la sélection.
 */
export function SiteRenderer({ config }: { config: SiteConfig }) {
  const template = resolveTemplate(config.templateId);
  const { Hero, Navigation, Section } = template.components;
  const sections = visibleSections(config, template.supportedSections).filter(
    (section) => section.id !== "hero",
  );

  return (
    <>
      <Navigation
        identity={config.identity}
        links={storefrontNavigationLinks()}
        ctaHref="#carte"
        ctaLabel="Voir la carte"
      />
      <main id="contenu">
        <Hero identity={config.identity} hero={config.hero} menuHref="#carte" />
        {sections.map((section) => (
          <Section key={section.id} section={section} config={config} />
        ))}
      </main>
    </>
  );
}
