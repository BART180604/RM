import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { demoMenu, demoMenuCategories, demoMenuItems } from "../features/catalog/services/demo-menu";
import {
  maxLocalMenuItems,
  menuItemsStorageKey,
  parseMenuCards,
  parseMenuCategories,
  parseMenuItems,
  parseMenuItemsWithStatus,
  saveMenuItem,
} from "../features/catalog/services/local-menu";
import { mergeMenuCards } from "../features/catalog/services/menu-rules";
import { primaryCatalogMenuId } from "../features/catalog/types/catalog.types";

describe("cartes locales", () => {
  it("rattache les anciennes catégories à la carte principale", () => {
    const legacyCategory = { ...demoMenuCategories[0], menuId: undefined };
    const [category] = parseMenuCategories(JSON.stringify([legacyCategory]));

    assert.equal(category.menuId, primaryCatalogMenuId);
  });

  it("conserve les cartes locales et ajoute la carte de démonstration", () => {
    const localMenu = {
      id: "carte-soir",
      name: "Menu du soir",
      origin: "local" as const,
      createdAt: "2026-12-06T09:00:00.000Z",
    };

    assert.deepEqual(mergeMenuCards([localMenu], [demoMenu]), [localMenu, demoMenu]);
    assert.deepEqual(parseMenuCards(JSON.stringify([localMenu, { id: 5 }])), [localMenu]);
  });

  it("signale les données illisibles au lieu de les confondre avec un menu vide", () => {
    assert.deepEqual(parseMenuItemsWithStatus(null), {
      items: [],
      hasInvalidData: false,
    });
    assert.deepEqual(parseMenuItemsWithStatus("données corrompues"), {
      items: [],
      hasInvalidData: true,
    });
    assert.deepEqual(parseMenuItemsWithStatus('[{"id":"invalide"}]'), {
      items: [],
      hasInvalidData: true,
    });
  });

  it("préserve les données illisibles et bloque toute écriture qui les remplacerait", () => {
    const invalidRaw = "données corrompues";
    const storage = new Map<string, string>([[menuItemsStorageKey, invalidRaw]]);
    const previousWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: {
        localStorage: {
          getItem: (key: string) => storage.get(key) ?? null,
          setItem: (key: string, value: string) => storage.set(key, value),
        },
        dispatchEvent: () => true,
      },
    });

    try {
      assert.throws(
        () => saveMenuItem(demoMenuItems[0]),
        /Aucune donnée n'a été remplacée/,
      );
      assert.equal(storage.get(menuItemsStorageKey), invalidRaw);
    } finally {
      if (previousWindow) {
        Object.defineProperty(globalThis, "window", previousWindow);
      } else {
        Reflect.deleteProperty(globalThis, "window");
      }
    }
  });

  it("refuse un 81e plat local sans remplacer les plats déjà enregistrés", () => {
    const storage = new Map<string, string>([
      [
        menuItemsStorageKey,
        JSON.stringify(
          Array.from({ length: maxLocalMenuItems }, (_, index) => ({
            ...demoMenuItems[0],
            id: `plat-local-${index}`,
            name: `Plat local ${index}`,
          })),
        ),
      ],
    ]);
    const previousWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: {
        localStorage: {
          getItem: (key: string) => storage.get(key) ?? null,
          setItem: (key: string, value: string) => storage.set(key, value),
        },
        dispatchEvent: () => true,
      },
    });

    try {
      const previousItems = storage.get(menuItemsStorageKey);
      assert.throws(
        () => saveMenuItem({ ...demoMenuItems[0], id: "plat-local-81" }),
        /Aucun plat existant n'a été remplacé/,
      );
      assert.equal(storage.get(menuItemsStorageKey), previousItems);
      assert.equal(parseMenuItems(storage.get(menuItemsStorageKey) ?? null).length, maxLocalMenuItems);
      saveMenuItem({ ...demoMenuItems[0], id: "plat-local-0", name: "Plat corrigé" });
      assert.equal(parseMenuItems(storage.get(menuItemsStorageKey) ?? null).length, maxLocalMenuItems);
      assert.equal(parseMenuItems(storage.get(menuItemsStorageKey) ?? null)[0]?.name, "Plat corrigé");
    } finally {
      if (previousWindow) {
        Object.defineProperty(globalThis, "window", previousWindow);
      } else {
        Reflect.deleteProperty(globalThis, "window");
      }
    }
  });
});
