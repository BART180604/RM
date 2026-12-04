"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  activityStorageKey,
  activityUpdatedEvent,
  parseActivity,
} from "../utils/local-activity";

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(activityUpdatedEvent, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(activityUpdatedEvent, onStoreChange);
  };
}

export function useLocalActivity() {
  const snapshot = useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(activityStorageKey),
    () => null,
  );
  return useMemo(() => parseActivity(snapshot), [snapshot]);
}
