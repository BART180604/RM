import type { ThemeId, TypographyId } from "../../site-config/types/site-config.types";
import type {
  SiteTheme,
  ThemeDefinition,
  TypographyDefinition,
} from "../types/site-theme.types";
import { fallbackThemeId, themeRegistry } from "./theme-registry";
import { fallbackTypographyId, typographyRegistry } from "./typography-registry";

export function resolveSiteTheme(
  themeId: ThemeId,
  typographyId: TypographyId,
): SiteTheme {
  return {
    theme: themeRegistry[themeId] ?? themeRegistry[fallbackThemeId],
    typography: typographyRegistry[typographyId] ?? typographyRegistry[fallbackTypographyId],
  };
}

/**
 * Un thème devient un jeu de variables CSS : les composants ne connaissent
 * jamais un code hexadécimal, seulement `var(--site-*)`.
 */
export function themeToCssVariables(
  theme: ThemeDefinition,
  typography: TypographyDefinition,
): Record<string, string> {
  return {
    "--site-canvas": theme.palette.canvas,
    "--site-surface": theme.palette.surface,
    "--site-surface-muted": theme.palette.surfaceMuted,
    "--site-ink": theme.palette.ink,
    "--site-ink-soft": theme.palette.inkSoft,
    "--site-accent": theme.palette.accent,
    "--site-accent-strong": theme.palette.accentStrong,
    "--site-accent-soft": theme.palette.accentSoft,
    "--site-border": theme.palette.border,
    "--site-on-accent": theme.palette.onAccent,
    "--site-font-display": typography.displayFamily,
    "--site-font-body": typography.bodyFamily,
  };
}
