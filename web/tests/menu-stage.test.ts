import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { CatalogCategory, CatalogItem } from "../features/catalog/types/catalog.types";
import {
  carouselPool,
  carouselSelection,
  categoryCounts,
  hasMenuPhoto,
  pageWindow,
  paginate,
  stageSlots,
} from "../features/catalog/services/menu-stage";

function item(overrides: Partial<CatalogItem> = {}): CatalogItem {
  return {
    id: "plat-1",
    name: "Poulet braisé",
    description: "Poulet mariné, riz parfumé.",
    categoryId: "cat-plats",
    unitPriceCents: 2500,
    currency: "XOF",
    optionGroups: [],
    prepMinutes: 20,
    availability: "DISPONIBLE",
    availabilityReason: "",
    availabilityHistory: [],
    imagePath: "/images/chicken-braise-demo-plate.jpg",
    origin: "demo",
    createdAt: "2026-11-01T08:00:00.000Z",
    updatedAt: "2026-11-01T08:00:00.000Z",
    ...overrides,
  };
}

function category(overrides: Partial<CatalogCategory> = {}): CatalogCategory {
  return {
    id: "cat-plats",
    menuId: "menu-principal",
    name: "Plats",
    position: 1,
    active: true,
    note: "",
    closures: [],
    origin: "demo",
    createdAt: "2026-11-01T08:00:00.000Z",
    ...overrides,
  };
}

describe("menu-stage", () => {
  it("reconnaît une photo principale ou de galerie", () => {
    assert.equal(hasMenuPhoto(item()), true);
    assert.equal(hasMenuPhoto(item({ imagePath: "", galleryImagePaths: ["/images/x.jpg"] })), true);
    assert.equal(hasMenuPhoto(item({ imagePath: "", galleryImagePaths: [] })), false);
  });

  it("limite le carrousel aux plats photographiés, disponibles d'abord", () => {
    const pool = carouselPool([
      item({ id: "sans-photo", imagePath: "" }),
      item({ id: "indisponible", availability: "INDISPONIBLE", name: "Aaa" }),
      item({ id: "disponible", name: "Zzz" }),
      item({ id: "disponible-2", name: "Bbb" }),
    ]);
    assert.deepEqual(
      pool.map((entry) => entry.id),
      ["disponible-2", "disponible", "indisponible"],
    );
  });

  it("calcule les voisins du carrousel en boucle", () => {
    assert.deepEqual(stageSlots(5, 0), { previous: 4, next: 1 });
    assert.deepEqual(stageSlots(5, 4), { previous: 3, next: 0 });
    assert.deepEqual(stageSlots(1, 0), { previous: null, next: null });
    assert.deepEqual(stageSlots(0, 0), { previous: null, next: null });
  });

  it("compose la vitrine avec les plats épinglés, sinon automatiquement", () => {
    const entries = [
      item({ id: "a", name: "Alpha" }),
      item({ id: "b", name: "Beta" }),
      item({ id: "c", name: "Gamma", imagePath: "" }),
    ];

    const curated = carouselSelection(entries, ["b", "c", "inconnu"]);
    assert.equal(curated.curated, true);
    assert.deepEqual(curated.items.map((entry) => entry.id), ["b"]);

    const automatic = carouselSelection(entries, []);
    assert.equal(automatic.curated, false);
    assert.deepEqual(automatic.items.map((entry) => entry.id), ["a", "b"]);
  });

  it("compte les plats par catégorie en gardant l'ouverture", () => {
    const counts = categoryCounts(
      [item(), item({ id: "plat-2" }), item({ id: "plat-3", categoryId: "cat-boissons" })],
      [category(), category({ id: "cat-desserts", name: "Desserts", active: false })],
    );
    assert.deepEqual(counts, [
      { id: "cat-plats", name: "Plats", active: true, count: 2 },
      { id: "cat-desserts", name: "Desserts", active: false, count: 0 },
    ]);
  });

  it("pagine en bornant la page et calcule l'affichage", () => {
    const entries = Array.from({ length: 25 }, (_, index) => index + 1);
    const first = paginate(entries, 1, 12);
    assert.deepEqual(first.items, entries.slice(0, 12));
    assert.deepEqual(
      { page: first.page, pageCount: first.pageCount, from: first.from, to: first.to, total: first.total },
      { page: 1, pageCount: 3, from: 1, to: 12, total: 25 },
    );

    const last = paginate(entries, 9, 12);
    assert.equal(last.page, 3);
    assert.deepEqual(last.items, [25]);
    assert.equal(last.from, 25);
    assert.equal(last.to, 25);

    const empty = paginate([], 2, 12);
    assert.deepEqual(
      { page: empty.page, pageCount: empty.pageCount, from: empty.from, to: empty.to },
      { page: 1, pageCount: 1, from: 0, to: 0 },
    );
  });

  it("refuse une taille de page invalide", () => {
    assert.throws(() => paginate([1, 2], 1, 0));
    assert.throws(() => paginate([1, 2], 1, 1.5));
  });

  it("affiche toutes les pages tant qu'elles tiennent", () => {
    assert.deepEqual(pageWindow(1, 1), [1]);
    assert.deepEqual(pageWindow(4, 7), [1, 2, 3, 4, 5, 6, 7]);
  });

  it("encadre la page courante avec des ellipses", () => {
    assert.deepEqual(pageWindow(1, 10), [1, 2, "ellipsis", 10]);
    assert.deepEqual(pageWindow(5, 10), [1, "ellipsis", 4, 5, 6, "ellipsis", 10]);
    assert.deepEqual(pageWindow(10, 10), [1, "ellipsis", 9, 10]);
    assert.deepEqual(pageWindow(99, 10), [1, "ellipsis", 9, 10]);
  });
});
