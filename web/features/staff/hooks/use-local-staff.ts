"use client";

import { useMemo, useSyncExternalStore } from "react";
import { parseStaff, staffStorageKey, staffUpdatedEvent } from "../services/local-staff";

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(staffUpdatedEvent, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(staffUpdatedEvent, onStoreChange);
  };
}

export function useLocalStaff() {
  const snapshot = useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(staffStorageKey),
    () => null,
  );
  return useMemo(() => parseStaff(snapshot), [snapshot]);
}
