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
  accentOverride: string | null = null,
): SiteTheme {
  return {
    theme: themeRegistry[themeId] ?? themeRegistry[fallbackThemeId],
    typography: typographyRegistry[typographyId] ?? typographyRegistry[fallbackTypographyId],
    accentOverride,
  };
}

/**
 * Un thème devient un jeu de variables CSS : les composants ne connaissent
 * jamais un code hexadécimal, seulement `var(--site-*)`.
 */
export function themeToCssVariables(
  theme: ThemeDefinition,
  typography: TypographyDefinition,
  accentOverride: string | null = null,
): Record<string, string> {
  const accent = accentOverride ?? theme.palette.accent;
  const accentStrong = accentOverride
    ? `color-mix(in srgb, ${accentOverride} 72%, #202020)`
    : theme.palette.accentStrong;
  const accentSoft = accentOverride
    ? `color-mix(in srgb, ${accentOverride} 16%, ${theme.palette.canvas})`
    : theme.palette.accentSoft;
  return {
    "--site-canvas": theme.palette.canvas,
    "--site-surface": theme.palette.surface,
    "--site-surface-muted": theme.palette.surfaceMuted,
    "--site-ink": theme.palette.ink,
    "--site-ink-soft": theme.palette.inkSoft,
    "--site-accent": accent,
    "--site-accent-strong": accentStrong,
    "--site-accent-soft": accentSoft,
    "--site-border": theme.palette.border,
    "--site-on-accent": theme.palette.onAccent,
    "--site-font-display": typography.displayFamily,
    "--site-font-body": typography.bodyFamily,
  };
}
