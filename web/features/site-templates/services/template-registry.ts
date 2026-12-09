import type { TemplateId } from "../../site-config/types/site-config.types";
import { luxuryDiningTemplate } from "../luxury-dining/luxury-dining-template";
import type { TemplateDefinition } from "../types/site-template.types";

/**
 * Templates = composition visuelle uniquement.
 * Le moteur storefront reste commun ; un template inconnu retombe sur
 * Luxury Dining au lieu de casser la page.
 */
export const templateRegistry: Record<TemplateId, TemplateDefinition> = {
  "luxury-dining": luxuryDiningTemplate,
};

export function resolveTemplate(templateId: TemplateId): TemplateDefinition {
  return templateRegistry[templateId] ?? templateRegistry["luxury-dining"];
}
