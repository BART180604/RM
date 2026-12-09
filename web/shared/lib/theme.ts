export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export const themeStorageKey = "restaumanager.theme.v1";
export const themeUpdatedEvent = "restaumanager:theme-updated";

export const themePreferences: readonly ThemePreference[] = ["light", "dark", "system"];

export function parseThemePreference(raw: string | null): ThemePreference {
  return raw === "light" || raw === "dark" || raw === "system" ? raw : "system";
}

export function resolveTheme(
  preference: ThemePreference,
  systemPrefersDark: boolean,
): ResolvedTheme {
  if (preference === "system") {
    return systemPrefersDark ? "dark" : "light";
  }
  return preference;
}

export function readThemePreference(): ThemePreference {
  try {
    return parseThemePreference(window.localStorage.getItem(themeStorageKey));
  } catch {
    return "system";
  }
}

export function saveThemePreference(preference: ThemePreference): void {
  try {
    window.localStorage.setItem(themeStorageKey, preference);
  } catch {
    // Stockage indisponible : le thème s'applique pour la session en cours.
  }
  document.documentElement.classList.add("theme-transition");
  window.setTimeout(() => document.documentElement.classList.remove("theme-transition"), 320);
  window.dispatchEvent(new Event(themeUpdatedEvent));
}

export function applyTheme(preference: ThemePreference): void {
  const systemPrefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.dataset.theme = resolveTheme(preference, systemPrefersDark);
}

/**
 * Script inline exécuté avant le premier rendu : évite le flash de thème.
 * Garde le même vocabulaire que `parseThemePreference` / `resolveTheme`.
 */
export const themeBootstrapScript = `(function(){try{var p=localStorage.getItem("${themeStorageKey}")||"system";var d=window.matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.dataset.theme=(p==="dark"||(p==="system"&&d))?"dark":"light"}catch(e){}})()`;
