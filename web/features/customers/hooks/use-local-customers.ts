"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  customersStorageKey,
  customersUpdatedEvent,
  parseCustomers,
} from "../services/local-customers";

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(customersUpdatedEvent, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(customersUpdatedEvent, onStoreChange);
  };
}

export function useLocalCustomers() {
  const snapshot = useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(customersStorageKey),
    () => null,
  );
  return useMemo(() => parseCustomers(snapshot), [snapshot]);
}
