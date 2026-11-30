"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  deliveriesStorageKey,
  deliveriesUpdatedEvent,
  parseDeliveries,
} from "../services/local-deliveries";

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(deliveriesUpdatedEvent, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(deliveriesUpdatedEvent, onStoreChange);
  };
}

export function useLocalDeliveries() {
  const snapshot = useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(deliveriesStorageKey),
    () => null,
  );
  return useMemo(() => parseDeliveries(snapshot), [snapshot]);
}
