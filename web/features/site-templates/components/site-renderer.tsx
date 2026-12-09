import type { SiteConfig } from "../../site-config/types/site-config.types";
import { resolveTemplate } from "../services/template-registry";
import { visibleSections } from "../services/site-sections";
import { SiteFrame } from "./site-frame";

/**
 * Compose la page d'accueil : le template fournit les composants,
 * la configuration fournit le contenu et l'ordre.
 */
export function SiteRenderer({ config, slug }: { config: SiteConfig; slug: string }) {
  const template = resolveTemplate(config.templateId);
  const { Hero, Section } = template.components;
  const sections = visibleSections(config, template.supportedSections).filter(
    (section) => section.id !== "hero",
  );

  return (
    <SiteFrame config={config} slug={slug}>
      <Hero identity={config.identity} hero={config.hero} menuHref={`/r/${slug}/menu`} />
      {sections.map((section) => (
        <Section key={section.id} section={section} config={config} slug={slug} />
      ))}
    </SiteFrame>
  );
}
