"use client";

import { useEffect, useRef } from "react";
import { MoonIcon, SunIcon } from "@/shared/components/icons";
import { useSiteAppearance } from "../hooks/use-site-appearance";
import type { SiteAppearance } from "../services/site-appearance";
import { themeToCssVariables } from "../services/site-theme";
import { themeRegistry } from "../services/theme-registry";
import { typographyRegistry } from "../services/typography-registry";
import type { ThemeId, TypographyId } from "../../site-config/types/site-config.types";

/**
 * Bascule clair/sombre du visiteur. Elle ne modifie que les variables du
 * conteneur du site, jamais le thème du back-office ni la configuration.
 */
export function SiteThemeToggle({
  slug,
  themeId,
  darkThemeId,
  typographyId,
  accentOverride,
  initialAppearance,
}: {
  slug: string;
  themeId: ThemeId;
  darkThemeId: ThemeId;
  typographyId: TypographyId;
  accentOverride: string | null;
  initialAppearance: SiteAppearance;
}) {
  const [appearance, setAppearance] = useSiteAppearance(slug, initialAppearance);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const root = buttonRef.current?.closest<HTMLElement>("[data-site-root]");
    if (!root) {
      return;
    }
    const theme = themeRegistry[appearance === "dark" ? darkThemeId : themeId];
    const variables = themeToCssVariables(
      theme,
      typographyRegistry[typographyId],
      accentOverride,
    );
    for (const [name, value] of Object.entries(variables)) {
      root.style.setProperty(name, value);
    }
    root.dataset.siteAppearance = appearance;
  }, [appearance, slug, themeId, darkThemeId, typographyId, accentOverride]);

  const isDark = appearance === "dark";
  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={() => setAppearance(isDark ? "light" : "dark")}
      aria-pressed={isDark}
      aria-label={isDark ? "Passer au thème clair" : "Passer au thème sombre"}
      title={isDark ? "Thème clair" : "Thème sombre"}
      className="site-luxury-nav__theme"
    >
      {isDark ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
    </button>
  );
}
