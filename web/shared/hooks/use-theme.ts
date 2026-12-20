"use client";

import { useEffect, useSyncExternalStore } from "react";
import {
  applyTheme,
  readThemePreference,
  resolveTheme,
  themeUpdatedEvent,
  transitionTheme,
  type ThemePreference,
} from "../lib/theme";

function subscribe(onStoreChange: () => void) {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(themeUpdatedEvent, onStoreChange);
  media.addEventListener("change", onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(themeUpdatedEvent, onStoreChange);
    media.removeEventListener("change", onStoreChange);
  };
}

export function useThemePreference(): ThemePreference {
  const preference = useSyncExternalStore(
    subscribe,
    readThemePreference,
    () => "system" as ThemePreference,
  );

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const syncTheme = () => {
      const nextTheme = resolveTheme(preference, media.matches);
      if (document.documentElement.dataset.theme !== nextTheme) {
        transitionTheme(() => applyTheme(preference));
      }
    };
    syncTheme();
    media.addEventListener("change", syncTheme);
    return () => media.removeEventListener("change", syncTheme);
  }, [preference]);

  return preference;
}
