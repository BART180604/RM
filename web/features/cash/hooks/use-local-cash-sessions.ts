"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  cashSessionsStorageKey,
  cashSessionsUpdatedEvent,
  parseCashSessions,
} from "../services/local-cash-sessions";

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(cashSessionsUpdatedEvent, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(cashSessionsUpdatedEvent, onStoreChange);
  };
}

export function useLocalCashSessions() {
  const snapshot = useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(cashSessionsStorageKey),
    () => null,
  );
  return useMemo(() => parseCashSessions(snapshot), [snapshot]);
}
