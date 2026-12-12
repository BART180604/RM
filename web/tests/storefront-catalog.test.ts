import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  demoMenuCategories,
  demoMenuItems,
} from "../features/catalog/services/demo-menu";
import { buildPublicCatalog, findPublicItem } from "../features/storefront/services/catalog-rules";
import { createDevCatalogRepository } from "../features/storefront/services/catalog-repository.dev";

const source = { categories: demoMenuCategories, items: demoMenuItems };

describe("catalogue public", () => {
  it("n'expose que les catégories ouvertes", () => {
    const catalog = buildPublicCatalog(source, { showUnavailable: true });
    assert.equal(catalog.categories.some((category) => category.id === "cat-desserts"), false);
    assert.equal(catalog.categories.every((category) => category.items.length > 0), true);
  });

  it("masque les plats indisponibles si la configuration le demande", () => {
    const withUnavailable = buildPublicCatalog(source, { showUnavailable: true });
    const withoutUnavailable = buildPublicCatalog(source, { showUnavailable: false });
    assert.ok(withUnavailable.itemCount > withoutUnavailable.itemCount);
    assert.equal(
      withoutUnavailable.categories.every((category) =>
        category.items.every((item) => item.available),
      ),
      true,
    );
    assert.equal(withoutUnavailable.availableCount, withoutUnavailable.itemCount);
  });

  it("convertit les prix en montants entiers de la devise du plat", () => {
    const catalog = buildPublicCatalog(source, { showUnavailable: true });
    const item = catalog.categories[0].items[0];
    assert.equal(Number.isSafeInteger(item.price.minorAmount), true);
    assert.equal(item.price.currency, "XOF");
  });

  it("retrouve un plat par identifiant, et rien hors catalogue", () => {
    const catalog = buildPublicCatalog(source, { showUnavailable: true });
    const item = catalog.categories[0].items[0];
    assert.equal(findPublicItem(catalog, item.id)?.id, item.id);
    assert.equal(findPublicItem(catalog, "plat-inconnu"), null);
  });

  it("isole les catalogues par restaurant dans l'adaptateur de développement", async () => {
    const repository = createDevCatalogRepository();
    const rive = await repository.load("tenant-rive-dore");
    const maquis = await repository.load("tenant-maquis-port");
    const inconnu = await repository.load("tenant-inconnu");
    assert.ok(rive.items.length > maquis.items.length);
    assert.equal(maquis.items.every((item) => item.categoryId === "cat-boissons"), true);
    assert.deepEqual(inconnu, { categories: [], items: [] });
  });

  it("n'expose jamais un plat masqué publiquement, même disponible", () => {
    const visibleItem = demoMenuItems.find(
      (item) => item.categoryId === "cat-plats" && item.availability === "DISPONIBLE",
    );
    assert.ok(visibleItem);
    const catalog = buildPublicCatalog(
      { categories: demoMenuCategories, items: [{ ...visibleItem, publicVisible: false }] },
      { showUnavailable: true },
    );
    assert.equal(catalog.itemCount, 0);
    assert.equal(catalog.categories.length, 0);
  });

  it("renvoie un catalogue vide sans catégorie ouverte", () => {
    const catalog = buildPublicCatalog(
      { categories: demoMenuCategories.map((category) => ({ ...category, active: false })), items: demoMenuItems },
      { showUnavailable: true },
    );
    assert.deepEqual(catalog, { categories: [], itemCount: 0, availableCount: 0 });
  });
});
