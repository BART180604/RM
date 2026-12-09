"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  cartStorageKey,
  cartUpdatedEvent,
  parseCartLines,
} from "../services/local-cart";
import type { CartLine } from "../types/cart.types";

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(cartUpdatedEvent, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(cartUpdatedEvent, onStoreChange);
  };
}

/** Panier temporaire de l'appareil, scopé par restaurant (slug). */
export function useCart(slug: string): CartLine[] {
  const snapshot = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return window.localStorage.getItem(cartStorageKey(slug));
      } catch {
        return null;
      }
    },
    () => null,
  );
  return useMemo(() => parseCartLines(snapshot), [snapshot]);
}
