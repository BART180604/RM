"use client";

import { useEffect, useSyncExternalStore } from "react";
import {
  applyTheme,
  readThemePreference,
  themeUpdatedEvent,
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
    applyTheme(preference);
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyTheme(preference);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [preference]);

  return preference;
}
