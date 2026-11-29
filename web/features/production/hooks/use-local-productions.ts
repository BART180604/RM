"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  parseProductionState,
  productionStateStorageKey,
  productionStateUpdatedEvent,
} from "../services/local-productions";
import type { ProductionLocalState } from "../types/production.types";

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(productionStateUpdatedEvent, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(productionStateUpdatedEvent, onStoreChange);
  };
}

function getSnapshot(): string | null {
  return window.localStorage.getItem(productionStateStorageKey);
}

function getServerSnapshot(): string | null {
  return null;
}

export function useLocalProductionState(): ProductionLocalState {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return useMemo(() => parseProductionState(snapshot), [snapshot]);
}
