"use client";

import { useEffect, useRef, type MouseEvent } from "react";
import { MoonIcon, SunIcon } from "@/shared/components/icons";
import { useSiteAppearance } from "../hooks/use-site-appearance";
import type { SiteAppearance } from "../services/site-appearance";
import { themeToCssVariables } from "../services/site-theme";
import { themeRegistry } from "../services/theme-registry";
import { typographyRegistry } from "../services/typography-registry";
import type { ThemeId, TypographyId } from "../../site-config/types/site-config.types";
import { transitionTheme } from "@/shared/lib/theme";

function applySiteAppearance(
  root: HTMLElement,
  appearance: SiteAppearance,
  themeId: ThemeId,
  darkThemeId: ThemeId,
  typographyId: TypographyId,
  accentOverride: string | null,
) {
  const theme = themeRegistry[appearance === "dark" ? darkThemeId : themeId];
  const variables = themeToCssVariables(theme, typographyRegistry[typographyId], accentOverride);
  for (const [name, value] of Object.entries(variables)) {
    root.style.setProperty(name, value);
  }
  root.dataset.siteAppearance = appearance;
}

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
    const update = () =>
      applySiteAppearance(root, appearance, themeId, darkThemeId, typographyId, accentOverride);
    if (root.dataset.siteAppearance && root.dataset.siteAppearance !== appearance) {
      transitionTheme(update);
    } else {
      update();
    }
  }, [appearance, slug, themeId, darkThemeId, typographyId, accentOverride]);

  const isDark = appearance === "dark";
  const toggleAppearance = (event: MouseEvent<HTMLButtonElement>) => {
    const nextAppearance = isDark ? "light" : "dark";
    const root = buttonRef.current?.closest<HTMLElement>("[data-site-root]");
    const bounds = event.currentTarget.getBoundingClientRect();
    const update = () => {
      if (root) {
        applySiteAppearance(
          root,
          nextAppearance,
          themeId,
          darkThemeId,
          typographyId,
          accentOverride,
        );
      }
      setAppearance(nextAppearance);
    };

    if (root) {
      transitionTheme(update, {
        x: bounds.left + bounds.width / 2,
        y: bounds.top + bounds.height / 2,
      });
    } else {
      update();
    }
  };

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={toggleAppearance}
      aria-pressed={isDark}
      aria-label={isDark ? "Passer au thème clair" : "Passer au thème sombre"}
      title={isDark ? "Thème clair" : "Thème sombre"}
      className="site-luxury-nav__theme"
    >
      {isDark ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
    </button>
  );
}
