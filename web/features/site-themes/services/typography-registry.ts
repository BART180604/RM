import type { TypographyId } from "../../site-config/types/site-config.types";
import type { TypographyDefinition } from "../types/site-theme.types";

const bodyFamily = 'var(--font-dm-sans), ui-sans-serif, system-ui, sans-serif';

/**
 * Liste contrôlée : seules ces combinaisons sont acceptées.
 * Ajouter une police distante est un changement de registre, pas un champ libre.
 */
export const typographyRegistry: Record<TypographyId, TypographyDefinition> = {
  "instrument-dm": {
    id: "instrument-dm",
    label: "Instrument Serif · DM Sans",
    displayFamily:
      'var(--font-instrument-serif), "Iowan Old Style", "Palatino Linotype", Georgia, serif',
    bodyFamily,
  },
  "georgia-dm": {
    id: "georgia-dm",
    label: "Georgia · DM Sans",
    displayFamily: 'Georgia, "Times New Roman", serif',
    bodyFamily,
  },
  "palatino-dm": {
    id: "palatino-dm",
    label: "Palatino · DM Sans",
    displayFamily: '"Palatino Linotype", Palatino, Georgia, serif',
    bodyFamily,
  },
};

export const fallbackTypographyId: TypographyId = "instrument-dm";
