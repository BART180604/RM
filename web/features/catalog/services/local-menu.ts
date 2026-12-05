import type { CatalogCategory, CatalogItem } from "../types/catalog.types";

export const menuItemsStorageKey = "restaumanager.menu-items.v1";
export const menuItemsUpdatedEvent = "restaumanager:menu-items-updated";
export const menuCategoriesStorageKey = "restaumanager.menu-categories.v1";
export const menuCategoriesUpdatedEvent = "restaumanager:menu-categories-updated";

function isCatalogItem(value: unknown): value is CatalogItem {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const item = value as Partial<CatalogItem>;
  const isStringList = (entries: unknown) =>
    entries === undefined || (Array.isArray(entries) && entries.every((entry) => typeof entry === "string"));
  return (
    typeof item.id === "string" &&
    typeof item.name === "string" &&
    typeof item.categoryId === "string" &&
    item.currency === "XOF" &&
    Number.isSafeInteger(item.unitPriceCents) &&
    Number.isSafeInteger(item.prepMinutes) &&
    (item.availability === "DISPONIBLE" || item.availability === "INDISPONIBLE") &&
    Array.isArray(item.optionGroups) &&
    Array.isArray(item.availabilityHistory) &&
    (item.galleryImagePaths === undefined ||
      (Array.isArray(item.galleryImagePaths) &&
        item.galleryImagePaths.every((path) => typeof path === "string"))) &&
    isStringList(item.ingredients) &&
    isStringList(item.allergens) &&
    isStringList(item.dietaryTags) &&
    typeof item.createdAt === "string"
  );
}

function isCatalogCategory(value: unknown): value is CatalogCategory {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const category = value as Partial<CatalogCategory>;
  return (
    typeof category.id === "string" &&
    typeof category.name === "string" &&
    Number.isSafeInteger(category.position) &&
    typeof category.active === "boolean" &&
    Array.isArray(category.closures) &&
    typeof category.createdAt === "string"
  );
}

export function parseMenuItems(raw: string | null): CatalogItem[] {
  if (!raw) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isCatalogItem) : [];
  } catch {
    return [];
  }
}

export function parseMenuCategories(raw: string | null): CatalogCategory[] {
  if (!raw) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isCatalogCategory) : [];
  } catch {
    return [];
  }
}

export function readMenuItems(): CatalogItem[] {
  return parseMenuItems(window.localStorage.getItem(menuItemsStorageKey));
}

export function readMenuCategories(): CatalogCategory[] {
  return parseMenuCategories(window.localStorage.getItem(menuCategoriesStorageKey));
}

export function saveMenuItem(item: CatalogItem): CatalogItem[] {
  const items = [item, ...readMenuItems().filter((entry) => entry.id !== item.id)].slice(0, 80);
  window.localStorage.setItem(menuItemsStorageKey, JSON.stringify(items));
  window.dispatchEvent(new Event(menuItemsUpdatedEvent));
  return items;
}

export function saveMenuCategory(category: CatalogCategory): CatalogCategory[] {
  return saveMenuCategories([category]);
}

export function saveMenuCategories(categories: CatalogCategory[]): CatalogCategory[] {
  const byId = new Map(readMenuCategories().map((category) => [category.id, category]));
  for (const category of categories) {
    byId.set(category.id, category);
  }
  const merged = [...byId.values()];
  window.localStorage.setItem(menuCategoriesStorageKey, JSON.stringify(merged));
  window.dispatchEvent(new Event(menuCategoriesUpdatedEvent));
  return merged;
}

export function findMenuItem(id: string): CatalogItem | undefined {
  return readMenuItems().find((item) => item.id === id);
}
