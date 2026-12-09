import type { TemplateDefinition } from "../types/site-template.types";
import { LuxuryHero } from "./luxury-hero";
import { LuxuryNavigation } from "./luxury-navigation";
import { LuxurySection } from "./luxury-section";

export const luxuryDiningTemplate: TemplateDefinition = {
  id: "luxury-dining",
  label: "Luxury Dining",
  description:
    "Composition éditoriale gastronomique : hero photographique, navigation flottante et sections aérées.",
  supportedSections: ["about", "menu-preview", "hours", "contact", "order-cta"],
  components: {
    Hero: LuxuryHero,
    Navigation: LuxuryNavigation,
    Section: LuxurySection,
  },
};
