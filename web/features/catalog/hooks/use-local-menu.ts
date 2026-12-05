"use client";

import { useMemo, useSyncExternalStore } from "react";
import { demoMenuCategories, demoMenuItems } from "../services/demo-menu";
import {
  menuCategoriesStorageKey,
  menuCategoriesUpdatedEvent,
  menuItemsStorageKey,
  menuItemsUpdatedEvent,
  parseMenuCategories,
  parseMenuItems,
} from "../services/local-menu";
import { mergeCategories, mergeMenuItems, sortCategories } from "../services/menu-rules";

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(menuItemsUpdatedEvent, onStoreChange);
  window.addEventListener(menuCategoriesUpdatedEvent, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(menuItemsUpdatedEvent, onStoreChange);
    window.removeEventListener(menuCategoriesUpdatedEvent, onStoreChange);
  };
}

function snapshot(): string {
  return [
    window.localStorage.getItem(menuItemsStorageKey) ?? "",
    window.localStorage.getItem(menuCategoriesStorageKey) ?? "",
  ].join("\u0000");
}

export function useLocalMenu() {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "\u0000");
  return useMemo(() => {
    const [itemsRaw, categoriesRaw] = raw.split("\u0000");
    const localItems = parseMenuItems(itemsRaw || null);
    const localCategories = parseMenuCategories(categoriesRaw || null);
    return {
      localItems,
      localCategories,
      items: mergeMenuItems(localItems, demoMenuItems),
      categories: sortCategories(mergeCategories(localCategories, demoMenuCategories)),
    };
  }, [raw]);
}
