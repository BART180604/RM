import {
  primaryCatalogMenuId,
  type CatalogCategory,
  type CatalogItem,
  type CatalogMenu,
} from "../types/catalog.types";
import { demoMenu } from "./demo-menu";

export const menuItemsStorageKey = "restaumanager.menu-items.v1";
export const menuItemsUpdatedEvent = "restaumanager:menu-items-updated";
export const menuCategoriesStorageKey = "restaumanager.menu-categories.v1";
export const menuCategoriesUpdatedEvent = "restaumanager:menu-categories-updated";
export const menuCardsStorageKey = "restaumanager.menu-cards.v1";
export const menuCardsUpdatedEvent = "restaumanager:menu-cards-updated";
export const activeMenuStorageKey = "restaumanager.active-menu.v1";
export const activeMenuUpdatedEvent = "restaumanager:active-menu-updated";
export const maxLocalMenuItems = 80;

type StoredCatalogCategory = Omit<CatalogCategory, "menuId"> & { menuId?: string };
export type ParsedMenuStorage<T> = {
  items: T[];
  hasInvalidData: boolean;
};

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

function isCatalogCategory(value: unknown): value is StoredCatalogCategory {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const category = value as Partial<CatalogCategory>;
  return (
    typeof category.id === "string" &&
    (category.menuId === undefined || typeof category.menuId === "string") &&
    typeof category.name === "string" &&
    Number.isSafeInteger(category.position) &&
    typeof category.active === "boolean" &&
    Array.isArray(category.closures) &&
    typeof category.createdAt === "string"
  );
}

function isCatalogMenu(value: unknown): value is CatalogMenu {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const menu = value as Partial<CatalogMenu>;
  return (
    typeof menu.id === "string" &&
    typeof menu.name === "string" &&
    (menu.origin === "demo" || menu.origin === "local") &&
    typeof menu.createdAt === "string"
  );
}

function parseStoredArray<T>(
  raw: string | null,
  isValid: (value: unknown) => value is T,
): ParsedMenuStorage<T> {
  if (raw === null) {
    return { items: [], hasInvalidData: false };
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return { items: [], hasInvalidData: true };
    }
    const items = parsed.filter(isValid);
    return { items, hasInvalidData: items.length !== parsed.length };
  } catch {
    return { items: [], hasInvalidData: true };
  }
}

export function parseMenuItemsWithStatus(raw: string | null): ParsedMenuStorage<CatalogItem> {
  return parseStoredArray(raw, isCatalogItem);
}

export function parseMenuCategoriesWithStatus(
  raw: string | null,
): ParsedMenuStorage<CatalogCategory> {
  const parsed = parseStoredArray(raw, isCatalogCategory);
  return {
    ...parsed,
    items: parsed.items.map((category) => ({
      ...category,
      menuId: category.menuId ?? primaryCatalogMenuId,
    })),
  };
}

export function parseMenuCardsWithStatus(raw: string | null): ParsedMenuStorage<CatalogMenu> {
  return parseStoredArray(raw, isCatalogMenu);
}

export function parseMenuItems(raw: string | null): CatalogItem[] {
  return parseMenuItemsWithStatus(raw).items;
}

export function parseMenuCategories(raw: string | null): CatalogCategory[] {
  return parseMenuCategoriesWithStatus(raw).items;
}

export function parseMenuCards(raw: string | null): CatalogMenu[] {
  return parseMenuCardsWithStatus(raw).items;
}

function assertMenuStorageIsValid<T>(
  key: string,
  label: string,
  parse: (raw: string | null) => ParsedMenuStorage<T>,
): void {
  if (parse(window.localStorage.getItem(key)).hasInvalidData) {
    throw new Error(
      `Les données locales des ${label} sont illisibles. Aucune donnée n'a été remplacée; téléchargez une sauvegarde depuis la page Menu avant de réessayer.`,
    );
  }
}

export function readMenuItems(): CatalogItem[] {
  return parseMenuItems(window.localStorage.getItem(menuItemsStorageKey));
}

export function readMenuCategories(): CatalogCategory[] {
  return parseMenuCategories(window.localStorage.getItem(menuCategoriesStorageKey));
}

export function readMenuCards(): CatalogMenu[] {
  return parseMenuCards(window.localStorage.getItem(menuCardsStorageKey));
}

export function readActiveMenuId(): string {
  return window.localStorage.getItem(activeMenuStorageKey) ?? demoMenu.id;
}

export function saveMenuCard(menu: CatalogMenu): CatalogMenu[] {
  assertMenuStorageIsValid(menuCardsStorageKey, "cartes", parseMenuCardsWithStatus);
  const menus = [menu, ...readMenuCards().filter((entry) => entry.id !== menu.id)];
  window.localStorage.setItem(menuCardsStorageKey, JSON.stringify(menus));
  window.dispatchEvent(new Event(menuCardsUpdatedEvent));
  return menus;
}

export function saveMenuCardAndCategory(menu: CatalogMenu, category: CatalogCategory): void {
  if (category.menuId !== menu.id) {
    throw new Error("La catégorie initiale doit appartenir à la nouvelle carte.");
  }

  assertMenuStorageIsValid(menuCardsStorageKey, "cartes", parseMenuCardsWithStatus);
  assertMenuStorageIsValid(menuCategoriesStorageKey, "catégories", parseMenuCategoriesWithStatus);
  const previousCards = window.localStorage.getItem(menuCardsStorageKey);
  const previousCategories = window.localStorage.getItem(menuCategoriesStorageKey);
  const previousActiveMenu = window.localStorage.getItem(activeMenuStorageKey);
  const menus = [menu, ...readMenuCards().filter((entry) => entry.id !== menu.id)];
  const categoriesById = new Map(readMenuCategories().map((entry) => [entry.id, entry]));
  categoriesById.set(category.id, category);

  try {
    window.localStorage.setItem(menuCardsStorageKey, JSON.stringify(menus));
    window.localStorage.setItem(menuCategoriesStorageKey, JSON.stringify([...categoriesById.values()]));
    window.localStorage.setItem(activeMenuStorageKey, menu.id);
  } catch (error) {
    try {
      restoreStorageValue(menuCardsStorageKey, previousCards);
      restoreStorageValue(menuCategoriesStorageKey, previousCategories);
      restoreStorageValue(activeMenuStorageKey, previousActiveMenu);
    } catch (rollbackError) {
      throw new AggregateError([error, rollbackError], "La nouvelle carte n'a pas pu être rétablie.");
    }
    throw error;
  }

  window.dispatchEvent(new Event(menuCardsUpdatedEvent));
  window.dispatchEvent(new Event(menuCategoriesUpdatedEvent));
  window.dispatchEvent(new Event(activeMenuUpdatedEvent));
}

export function setActiveMenuId(menuId: string): void {
  window.localStorage.setItem(activeMenuStorageKey, menuId);
  window.dispatchEvent(new Event(activeMenuUpdatedEvent));
}

function restoreStorageValue(key: string, value: string | null): void {
  if (value === null) {
    window.localStorage.removeItem(key);
  } else {
    window.localStorage.setItem(key, value);
  }
}

export function saveMenuItem(item: CatalogItem): CatalogItem[] {
  assertMenuStorageIsValid(menuItemsStorageKey, "plats", parseMenuItemsWithStatus);
  const existingItems = readMenuItems();
  assertMenuItemCapacity(item.id, existingItems);
  const items = [item, ...existingItems.filter((entry) => entry.id !== item.id)];
  window.localStorage.setItem(menuItemsStorageKey, JSON.stringify(items));
  window.dispatchEvent(new Event(menuItemsUpdatedEvent));
  return items;
}

export function assertMenuItemCapacity(itemId: string, existingItems = readMenuItems()): void {
  if (
    !existingItems.some((entry) => entry.id === itemId) &&
    existingItems.length >= maxLocalMenuItems
  ) {
    throw new Error(
      `La limite de ${maxLocalMenuItems} fiches locales est atteinte. Aucun plat existant n'a été remplacé.`,
    );
  }
}

export function saveMenuCategory(category: CatalogCategory): CatalogCategory[] {
  return saveMenuCategories([category]);
}

export function saveMenuCategories(categories: CatalogCategory[]): CatalogCategory[] {
  assertMenuStorageIsValid(menuCategoriesStorageKey, "catégories", parseMenuCategoriesWithStatus);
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
