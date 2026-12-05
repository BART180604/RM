"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  onboardingStorageKey,
  onboardingUpdatedEvent,
  parseOnboarding,
} from "../services/local-onboarding";

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(onboardingUpdatedEvent, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(onboardingUpdatedEvent, onStoreChange);
  };
}

export function useLocalOnboarding() {
  const snapshot = useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(onboardingStorageKey),
    () => null,
  );
  return useMemo(() => parseOnboarding(snapshot), [snapshot]);
}
