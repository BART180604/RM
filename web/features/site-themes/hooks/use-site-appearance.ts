"use client";

import { useSyncExternalStore } from "react";
import {
  readSiteAppearance,
  saveSiteAppearance,
  siteAppearanceUpdatedEvent,
  type SiteAppearance,
} from "../services/site-appearance";

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(siteAppearanceUpdatedEvent, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(siteAppearanceUpdatedEvent, onStoreChange);
  };
}

export function useSiteAppearance(
  slug: string,
  fallback: SiteAppearance,
): [SiteAppearance, (value: SiteAppearance) => void] {
  const appearance = useSyncExternalStore(
    subscribe,
    () => readSiteAppearance(slug, fallback),
    () => fallback,
  );
  return [appearance, (value) => saveSiteAppearance(slug, value)];
}
