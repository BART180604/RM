import type { CSSProperties, ReactNode } from "react";
import { themeToCssVariables } from "../services/site-theme";
import type { SiteTheme } from "../types/site-theme.types";

/**
 * Applique un thème de site à son sous-arbre via des variables CSS.
 * Le layout du site client est indépendant de celui du back-office.
 */
export function SiteSurface({
  theme,
  children,
}: {
  theme: SiteTheme;
  children: ReactNode;
}) {
  return (
    <div
      data-site-root
      data-site-theme={theme.theme.mode}
      style={themeToCssVariables(theme.theme, theme.typography, theme.accentOverride) as CSSProperties}
      className="site-surface min-h-screen bg-[var(--site-canvas)] text-[var(--site-ink)]"
    >
      {children}
    </div>
  );
}
