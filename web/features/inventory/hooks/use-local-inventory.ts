"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  inventoryStorageKey,
  inventoryUpdatedEvent,
  parseInventory,
} from "../services/local-inventory";

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(inventoryUpdatedEvent, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(inventoryUpdatedEvent, onStoreChange);
  };
}

export function useLocalInventory() {
  const snapshot = useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(inventoryStorageKey),
    () => null,
  );
  return useMemo(() => parseInventory(snapshot), [snapshot]);
}
