import type { ThemeId } from "../../site-config/types/site-config.types";
import type { ThemeDefinition } from "../types/site-theme.types";

/**
 * Thèmes du site public, indépendants des templates.
 * Pure White & Gold est le thème clair de référence ;
 * Obsidian & Champagne son pendant sombre.
 */
export const themeRegistry: Record<ThemeId, ThemeDefinition> = {
  "pure-white-gold": {
    id: "pure-white-gold",
    label: "Pure White & Gold",
    mode: "light",
    palette: {
      canvas: "#ffffff",
      surface: "#ffffff",
      surfaceMuted: "#f8f7f3",
      ink: "#202020",
      inkSoft: "#6f6a60",
      accent: "#c7a66a",
      accentStrong: "#a9853f",
      accentSoft: "#eee9df",
      border: "#eee9df",
      onAccent: "#202020",
    },
    typographyIds: ["instrument-dm", "georgia-dm", "palatino-dm"],
  },
  "obsidian-champagne": {
    id: "obsidian-champagne",
    label: "Obsidian & Champagne",
    mode: "dark",
    palette: {
      canvas: "#151515",
      surface: "#222222",
      surfaceMuted: "#2a2926",
      ink: "#faf9f6",
      inkSoft: "#b5b0a6",
      accent: "#c6a56b",
      accentStrong: "#e4d2ad",
      accentSoft: "#2e2a22",
      border: "#383630",
      onAccent: "#151515",
    },
    typographyIds: ["instrument-dm", "georgia-dm", "palatino-dm"],
  },
};

export const fallbackThemeId: ThemeId = "pure-white-gold";
