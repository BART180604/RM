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
    const rive = await repository.load({ tenantId: "11111111-1111-4111-8111-111111111111", slug: "demo" });
    const maquis = await repository.load({ tenantId: "22222222-2222-4222-8222-222222222222", slug: "demo" });
    const inconnu = await repository.load({ tenantId: "tenant-inconnu", slug: "demo" });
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

  it("sert le catalogue du nouveau restaurant sans mélanger les tenants", async () => {
    const repository = createDevCatalogRepository();
    const jardin = await repository.load({ tenantId: "33333333-3333-4333-8333-333333333333", slug: "demo" });
    const rive = await repository.load({ tenantId: "11111111-1111-4111-8111-111111111111", slug: "demo" });
    assert.ok(jardin.items.every((item) => item.id.startsWith("jardin-")));
    assert.ok(rive.items.every((item) => !item.id.startsWith("jardin-")));

    const catalog = buildPublicCatalog(jardin, { showUnavailable: true });
    const ids = catalog.categories.flatMap((category) => category.items.map((item) => item.id));
    assert.equal(ids.includes("jardin-entree-avocat"), true);
    assert.equal(ids.includes("jardin-dessert-masque"), false);
    assert.equal(catalog.categories.some((category) => category.id === "jardin-cat-boissons"), false);
  });

  it("renvoie un catalogue vide sans catégorie ouverte", () => {
    const catalog = buildPublicCatalog(
      { categories: demoMenuCategories.map((category) => ({ ...category, active: false })), items: demoMenuItems },
      { showUnavailable: true },
    );
    assert.deepEqual(catalog, { categories: [], itemCount: 0, availableCount: 0 });
  });
});
