"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  expensesStorageKey,
  expensesUpdatedEvent,
  parseExpenses,
} from "../services/local-expenses";

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(expensesUpdatedEvent, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(expensesUpdatedEvent, onStoreChange);
  };
}

export function useLocalExpenses() {
  const snapshot = useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(expensesStorageKey),
    () => null,
  );
  return useMemo(() => parseExpenses(snapshot), [snapshot]);
}
