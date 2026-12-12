export type SiteAppearance = "light" | "dark";

export const siteAppearanceUpdatedEvent = "restaumanager:site-appearance-updated";

export function siteAppearanceKey(slug: string): string {
  return `restaumanager.site-appearance.${slug}.v1`;
}

/** Préférence de visite, propre au site du restaurant, sans donnée personnelle. */
export function parseSiteAppearance(
  raw: string | null,
  fallback: SiteAppearance,
): SiteAppearance {
  return raw === "dark" || raw === "light" ? raw : fallback;
}

export function readSiteAppearance(slug: string, fallback: SiteAppearance): SiteAppearance {
  try {
    return parseSiteAppearance(window.localStorage.getItem(siteAppearanceKey(slug)), fallback);
  } catch {
    return fallback;
  }
}

export function saveSiteAppearance(slug: string, value: SiteAppearance): void {
  try {
    window.localStorage.setItem(siteAppearanceKey(slug), value);
  } catch {
    // Stockage indisponible : l'apparence s'applique pour la page en cours.
  }
  window.dispatchEvent(new Event(siteAppearanceUpdatedEvent));
}
