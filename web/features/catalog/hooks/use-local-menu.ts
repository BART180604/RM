"use client";

import { useMemo, useSyncExternalStore } from "react";
import { demoMenu, demoMenuCategories, demoMenuItems } from "../services/demo-menu";
import {
  activeMenuStorageKey,
  activeMenuUpdatedEvent,
  menuCardsStorageKey,
  menuCardsUpdatedEvent,
  menuCategoriesStorageKey,
  menuCategoriesUpdatedEvent,
  menuItemsStorageKey,
  menuItemsUpdatedEvent,
  parseMenuCardsWithStatus,
  parseMenuCategoriesWithStatus,
  parseMenuItemsWithStatus,
} from "../services/local-menu";
import { mergeCategories, mergeMenuItems, mergeMenuCards, sortCategories } from "../services/menu-rules";

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(menuCardsUpdatedEvent, onStoreChange);
  window.addEventListener(activeMenuUpdatedEvent, onStoreChange);
  window.addEventListener(menuItemsUpdatedEvent, onStoreChange);
  window.addEventListener(menuCategoriesUpdatedEvent, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(menuCardsUpdatedEvent, onStoreChange);
    window.removeEventListener(activeMenuUpdatedEvent, onStoreChange);
    window.removeEventListener(menuItemsUpdatedEvent, onStoreChange);
    window.removeEventListener(menuCategoriesUpdatedEvent, onStoreChange);
  };
}

function snapshot(): string {
  return [
    window.localStorage.getItem(menuCardsStorageKey) ?? "",
    window.localStorage.getItem(activeMenuStorageKey) ?? "",
    window.localStorage.getItem(menuItemsStorageKey) ?? "",
    window.localStorage.getItem(menuCategoriesStorageKey) ?? "",
  ].join("\u0000");
}

export function useLocalMenu() {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "\u0000");
  return useMemo(() => {
    const [menusRaw, activeMenuIdRaw, itemsRaw, categoriesRaw] = raw.split("\u0000");
    const storedMenus = parseMenuCardsWithStatus(menusRaw || null);
    const storedItems = parseMenuItemsWithStatus(itemsRaw || null);
    const storedCategories = parseMenuCategoriesWithStatus(categoriesRaw || null);
    const menus = mergeMenuCards(storedMenus.items, [demoMenu]);
    const requestedMenuId = activeMenuIdRaw || demoMenu.id;
    const activeMenuId = menus.some((menu) => menu.id === requestedMenuId) ? requestedMenuId : demoMenu.id;
    const allCategories = sortCategories(
      mergeCategories(storedCategories.items, demoMenuCategories),
    );
    const categoryIds = new Set(
      allCategories.filter((category) => category.menuId === activeMenuId).map((category) => category.id),
    );
    const allItems = mergeMenuItems(storedItems.items, demoMenuItems);
    return {
      menus,
      activeMenuId,
      allItems,
      allCategories,
      items: allItems.filter((item) => categoryIds.has(item.categoryId)),
      categories: allCategories.filter((category) => category.menuId === activeMenuId),
      storageIssues: [
        ...(storedMenus.hasInvalidData ? ["cartes"] : []),
        ...(storedItems.hasInvalidData ? ["plats"] : []),
        ...(storedCategories.hasInvalidData ? ["catégories"] : []),
      ],
    };
  }, [raw]);
}
