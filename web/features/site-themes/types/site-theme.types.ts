import type { ThemeId, TypographyId } from "../../site-config/types/site-config.types";

export type ThemePalette = {
  canvas: string;
  surface: string;
  surfaceMuted: string;
  ink: string;
  inkSoft: string;
  accent: string;
  accentStrong: string;
  accentSoft: string;
  border: string;
  onAccent: string;
};

export type ThemeDefinition = {
  id: ThemeId;
  label: string;
  mode: "light" | "dark";
  palette: ThemePalette;
  typographyIds: readonly TypographyId[];
};

export type TypographyDefinition = {
  id: TypographyId;
  label: string;
  displayFamily: string;
  bodyFamily: string;
};

export type SiteTheme = {
  theme: ThemeDefinition;
  typography: TypographyDefinition;
  accentOverride: string | null;
};
