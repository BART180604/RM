"use client";

import { useMemo, useSyncExternalStore } from "react";
import { parseSettings, settingsStorageKey, settingsUpdatedEvent } from "../services/local-settings";

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(settingsUpdatedEvent, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(settingsUpdatedEvent, onStoreChange);
  };
}

export function useLocalSettings() {
  const snapshot = useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(settingsStorageKey),
    () => null,
  );
  return useMemo(() => parseSettings(snapshot), [snapshot]);
}
