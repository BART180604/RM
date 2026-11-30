"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  correctionsStorageKey,
  parseCorrections,
  parsePayments,
  paymentsStorageKey,
  paymentsUpdatedEvent,
} from "../services/local-payments";

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(paymentsUpdatedEvent, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(paymentsUpdatedEvent, onStoreChange);
  };
}

export function useLocalPayments() {
  const paymentsSnapshot = useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(paymentsStorageKey),
    () => null,
  );
  const correctionsSnapshot = useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(correctionsStorageKey),
    () => null,
  );

  return useMemo(
    () => ({
      payments: parsePayments(paymentsSnapshot),
      corrections: parseCorrections(correctionsSnapshot),
    }),
    [paymentsSnapshot, correctionsSnapshot],
  );
}
