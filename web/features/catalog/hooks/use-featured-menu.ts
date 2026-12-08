"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  featuredMenuStorageKey,
  featuredMenuUpdatedEvent,
  parseFeaturedIds,
} from "../services/local-featured";

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(featuredMenuUpdatedEvent, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(featuredMenuUpdatedEvent, onStoreChange);
  };
}

export function useFeaturedMenu(): string[] {
  const snapshot = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return window.localStorage.getItem(featuredMenuStorageKey);
      } catch {
        return null;
      }
    },
    () => null,
  );
  return useMemo(() => parseFeaturedIds(snapshot), [snapshot]);
}
