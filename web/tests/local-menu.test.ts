import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { demoMenu, demoMenuCategories } from "../features/catalog/services/demo-menu";
import { parseMenuCards, parseMenuCategories } from "../features/catalog/services/local-menu";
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
});
