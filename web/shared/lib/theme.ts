export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export const themeStorageKey = "restaumanager.theme.v1";
export const themeUpdatedEvent = "restaumanager:theme-updated";

export const themePreferences: readonly ThemePreference[] = ["light", "dark", "system"];

export type ThemeTransitionOrigin = { x: number; y: number };

let fallbackTransitionTimer: number | undefined;
let viewTransitionId = 0;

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

export function saveThemePreference(
  preference: ThemePreference,
  origin?: ThemeTransitionOrigin,
): void {
  try {
    window.localStorage.setItem(themeStorageKey, preference);
  } catch {
    // Stockage indisponible : le thème s'applique pour la session en cours.
  }

  const root = document.documentElement;
  const nextTheme = resolveTheme(
    preference,
    window.matchMedia("(prefers-color-scheme: dark)").matches,
  );
  const update = () => {
    applyTheme(preference);
    window.dispatchEvent(new Event(themeUpdatedEvent));
  };

  if (root.dataset.theme === nextTheme) {
    update();
  } else {
    transitionTheme(update, origin);
  }
}

export function applyTheme(preference: ThemePreference): void {
  const systemPrefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const nextTheme = resolveTheme(preference, systemPrefersDark);
  if (document.documentElement.dataset.theme !== nextTheme) {
    document.documentElement.dataset.theme = nextTheme;
  }
}

export function transitionTheme(
  update: () => void,
  origin?: ThemeTransitionOrigin,
): void {
  const root = document.documentElement;
  if (fallbackTransitionTimer !== undefined) {
    window.clearTimeout(fallbackTransitionTimer);
    fallbackTransitionTimer = undefined;
  }
  root.classList.remove("theme-transition");

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    update();
    return;
  }

  if (
    document.visibilityState === "visible" &&
    typeof document.startViewTransition === "function"
  ) {
    if (origin) {
      root.style.setProperty("--theme-transition-x", `${origin.x}px`);
      root.style.setProperty("--theme-transition-y", `${origin.y}px`);
    } else {
      root.style.removeProperty("--theme-transition-x");
      root.style.removeProperty("--theme-transition-y");
    }

    const transitionId = ++viewTransitionId;
    const transition = document.startViewTransition(update);
    const clearOrigin = () => {
      if (transitionId === viewTransitionId) {
        root.style.removeProperty("--theme-transition-x");
        root.style.removeProperty("--theme-transition-y");
      }
    };
    void transition.finished.then(clearOrigin, clearOrigin);
    return;
  }

  root.classList.add("theme-transition");
  try {
    update();
  } finally {
    fallbackTransitionTimer = window.setTimeout(() => {
      root.classList.remove("theme-transition");
      fallbackTransitionTimer = undefined;
    }, 340);
  }
}

/**
 * Script inline exécuté avant le premier rendu : évite le flash de thème.
 * Garde le même vocabulaire que `parseThemePreference` / `resolveTheme`.
 */
export const themeBootstrapScript = `(function(){try{var p=localStorage.getItem("${themeStorageKey}")||"system";var d=window.matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.dataset.theme=(p==="dark"||(p==="system"&&d))?"dark":"light"}catch(e){}})()`;
