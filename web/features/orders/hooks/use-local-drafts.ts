"use client";

import { useMemo, useSyncExternalStore } from "react";
import { draftsStorageKey, draftsUpdatedEvent, parseDrafts } from "../services/local-drafts";

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(draftsUpdatedEvent, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(draftsUpdatedEvent, onStoreChange);
  };
}

function getSnapshot(): string | null {
  return window.localStorage.getItem(draftsStorageKey);
}

function getServerSnapshot(): string | null {
  return null;
}

export function useLocalDrafts() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return useMemo(() => parseDrafts(snapshot), [snapshot]);
}
