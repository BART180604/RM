import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  closeCategory,
  createCategory,
  createMenuCard,
  createMenuItem,
  availabilityLabel,
  formatPrepMinutes,
  hasErrors,
  itemsForMenu,
  menuItemStats,
  menuItemToDraft,
  mergeMenuItems,
  optionChoiceCount,
  reopenCategory,
  reorderCategory,
  searchMenuItems,
  setItemAvailability,
  sortMenuItems,
  updateCategory,
  updateMenuItem,
  validateCategoryDraft,
  validateMenuCardDraft,
  validateMenuDraft,
  validateOptionGroups,
} from "../features/catalog/services/menu-rules";
import {
  demoMenuCategories,
  demoMenuItems,
} from "../features/catalog/services/demo-menu";
import type {
  CatalogCategory,
  CatalogItem,
  CatalogOptionGroup,
} from "../features/catalog/types/catalog.types";

const riz = demoMenuItems.find((item) => item.id === "plat-riz-poulet");
const salade = demoMenuItems.find((item) => item.id === "plat-salade");
const brochettes = demoMenuItems.find((item) => item.id === "plat-brochettes-boeuf");

if (!riz || !salade || !brochettes) {
  throw new Error("Données de démonstration du menu introuvables.");
}

describe("cartes distinctes", () => {
  it("crée une carte séparée avec des catégories propres", () => {
    const menu = createMenuCard(
      { name: "Menu du soir" },
      {
        id: "CARTE-SOIR",
        createdAt: "2026-12-05T09:00:00.000Z",
        existing: [{ id: "CARTE-MIDI", name: "Menu du midi", origin: "local", createdAt: "" }],
      },
    );
    const category = createCategory(
      { name: "Plats", note: "" },
      {
        id: "CAT-SOIR",
        createdAt: "2026-12-05T09:00:00.000Z",
        menuId: menu.id,
      },
    );

    assert.equal(menu.name, "Menu du soir");
    assert.equal(menu.origin, "local");
    assert.equal(category.menuId, menu.id);
  });

  it("refuse un nom vide ou déjà utilisé sans tenir compte des accents", () => {
    const existing = [{ id: "CARTE-MIDI", name: "Menu du midi", origin: "local" as const, createdAt: "" }];
    assert.ok(validateMenuCardDraft({ name: "" }).name);
    assert.ok(validateMenuCardDraft({ name: "menu du mídí" }, existing).name);
    assert.equal(validateMenuCardDraft({ name: "Menu du soir" }, existing).name, undefined);
  });
});

function group(overrides: Partial<CatalogOptionGroup> = {}): CatalogOptionGroup {
  return {
    id: "groupe-1",
    label: "Accompagnement",
    required: true,
    minSelections: 1,
    maxSelections: 1,
    choices: [
      { id: "choix-1", label: "Riz", priceDeltaCents: 0 },
      { id: "choix-2", label: "Attiéké", priceDeltaCents: 300 },
    ],
    ...overrides,
  };
}

describe("catégories de la carte", () => {
  it("crée une catégorie ouverte en fin de liste", () => {
    const category = createCategory(
      { name: "Grillades", note: "Service du soir" },
      { id: "CAT-LOCAL-1", createdAt: "2026-12-05T09:00:00.000Z", existing: demoMenuCategories },
    );
    assert.equal(category.active, true);
    assert.equal(category.position, demoMenuCategories.length + 1);
    assert.deepEqual(category.closures, []);
    assert.equal(category.origin, "local");
  });

  it("refuse un nom vide ou déjà utilisé", () => {
    assert.ok(validateCategoryDraft({ name: "A", note: "" }).name);
    assert.ok(
      validateCategoryDraft({ name: "plats", note: "" }, demoMenuCategories).name,
    );
    assert.equal(
      hasErrors(validateCategoryDraft({ name: "Boissons fraîches", note: "" }, demoMenuCategories)),
      false,
    );
  });

  it("corrige une catégorie sans changer son ordre", () => {
    const updated = updateCategory(
      demoMenuCategories[0],
      { name: "Plats principaux", note: "Nouvelle note" },
      demoMenuCategories,
    );
    assert.equal(updated.name, "Plats principaux");
    assert.equal(updated.position, demoMenuCategories[0].position);
    assert.equal(updated.origin, demoMenuCategories[0].origin);
  });

  it("réordonne et renumérote les positions", () => {
    const moved = reorderCategory(demoMenuCategories, "cat-boissons", "up");
    assert.deepEqual(
      moved.map((category) => category.name),
      ["Plats", "Boissons", "Léger", "Desserts"],
    );
    assert.deepEqual(
      moved.map((category) => category.position),
      [1, 2, 3, 4],
    );
    assert.deepEqual(
      reorderCategory(demoMenuCategories, "cat-plats", "up"),
      demoMenuCategories.map((category, index) => ({ ...category, position: index + 1 })),
    );
  });

  it("refuse de fermer la dernière catégorie ouverte", () => {
    const only: CatalogCategory[] = [
      { ...demoMenuCategories[0], closures: [] },
    ];
    assert.throws(
      () =>
        closeCategory(only, [], "cat-plats", {
          at: "2026-12-05T09:00:00.000Z",
          reason: "Test",
          author: "Propriétaire",
        }),
      /dernière catégorie ouverte/,
    );
  });

  it("refuse de fermer une catégorie qui contient des plats disponibles", () => {
    assert.throws(
      () =>
        closeCategory(demoMenuCategories, demoMenuItems, "cat-plats", {
          at: "2026-12-05T09:00:00.000Z",
          reason: "Réorganisation de la carte",
          author: "Propriétaire",
        }),
      /encore disponibles/,
    );
  });

  it("ferme avec un motif, conserve l'historique et ne supprime rien", () => {
    const items = demoMenuItems
      .filter((item) => item.categoryId === "cat-leger")
      .map((item) => ({ ...item, availability: "INDISPONIBLE" as const }));
    const closed = closeCategory(demoMenuCategories, items, "cat-leger", {
      at: "2026-12-05T09:00:00.000Z",
      reason: "Aucune salade fraîche cette semaine",
      author: "Propriétaire",
    });
    const category = closed.find((entry) => entry.id === "cat-leger");
    assert.equal(category?.active, false);
    assert.equal(category?.closures.at(-1)?.reason, "Aucune salade fraîche cette semaine");
    assert.equal(closed.length, demoMenuCategories.length);

    const reopened = reopenCategory(closed, "cat-leger");
    const reopenedCategory = reopened.find((entry) => entry.id === "cat-leger");
    assert.equal(reopenedCategory?.active, true);
    assert.equal(reopenedCategory?.closures.length, category?.closures.length);
  });

  it("exige un motif de fermeture lisible", () => {
    assert.throws(
      () =>
        closeCategory(demoMenuCategories, [], "cat-boissons", {
          at: "2026-12-05T09:00:00.000Z",
          reason: "x",
          author: "Propriétaire",
        }),
      /motif de fermeture/,
    );
  });
});

describe("fiche plat et options", () => {
  it("accepte la fiche de démonstration sans erreur", () => {
    assert.equal(hasErrors(validateMenuDraft(menuItemToDraft(riz), demoMenuCategories)), false);
  });

  it("refuse un prix décimal, nul ou négatif", () => {
    const base = menuItemToDraft(riz);
    assert.match(
      validateMenuDraft({ ...base, unitPriceCents: 1500.5 }, demoMenuCategories).unitPriceCents ?? "",
      /entier/,
    );
    assert.ok(validateMenuDraft({ ...base, unitPriceCents: 0 }, demoMenuCategories).unitPriceCents);
    assert.ok(validateMenuDraft({ ...base, unitPriceCents: -100 }, demoMenuCategories).unitPriceCents);
  });

  it("refuse une catégorie fermée et un temps de préparation hors bornes", () => {
    const base = menuItemToDraft(riz);
    const closed = validateMenuDraft({ ...base, categoryId: "cat-desserts" }, demoMenuCategories);
    assert.match(closed.categoryId ?? "", /fermée/);
    assert.ok(validateMenuDraft({ ...base, prepMinutes: 300 }, demoMenuCategories).prepMinutes);
    assert.ok(validateMenuDraft({ ...base, prepMinutes: 2.5 }, demoMenuCategories).prepMinutes);
  });

  it("valide les minimums, maximums et suppléments des groupes", () => {
    assert.equal(validateOptionGroups([group()]), null);
    assert.equal(validateOptionGroups([group({ required: false, minSelections: 0 })]), null);
    assert.match(validateOptionGroups([group({ minSelections: 0 })]) ?? "", /obligatoire/);
    assert.match(validateOptionGroups([group({ maxSelections: 3 })]) ?? "", /plus de choix/);
    assert.match(
      validateOptionGroups([group({ minSelections: 2 })]) ?? "",
      /dépasse son maximum/,
    );
    assert.match(validateOptionGroups([group({ choices: [] })]) ?? "", /aucun choix/);
    assert.match(
      validateOptionGroups([
        group({
          choices: [
            { id: "a", label: "Riz", priceDeltaCents: -100 },
            { id: "b", label: "Attiéké", priceDeltaCents: 0 },
          ],
        }),
      ]) ?? "",
      /entier positif/,
    );
  });

  it("crée un plat disponible avec son premier historique", () => {
    const item = createMenuItem(
      { ...menuItemToDraft(riz), name: "Riz au poulet du jour" },
      {
        id: "PLAT-LOCAL-1",
        createdAt: "2026-12-05T09:00:00.000Z",
        categories: demoMenuCategories,
        existing: demoMenuItems,
      },
    );
    assert.equal(item.availability, "DISPONIBLE");
    assert.equal(item.origin, "local");
    assert.equal(item.currency, "XOF");
    assert.equal(item.availabilityHistory.length, 1);
    assert.equal(item.unitPriceCents, riz.unitPriceCents);
  });

  it("conserve la visibilité publique sur une création et une modification", () => {
    const draft = { ...menuItemToDraft(riz), publicVisible: false };
    const created = createMenuItem(
      { ...draft, name: "Plat masqué publiquement" },
      {
        id: "PLAT-MASQUE",
        createdAt: "2026-12-12T09:00:00.000Z",
        categories: demoMenuCategories,
        existing: demoMenuItems,
      },
    );
    assert.equal(created.publicVisible, false);

    const updated = updateMenuItem(riz, { ...menuItemToDraft(riz), publicVisible: true }, {
      categories: demoMenuCategories,
      updatedAt: "2026-12-12T10:00:00.000Z",
    });
    assert.equal(updated.publicVisible, true);
  });

  it("conserve la galerie et les repères alimentaires sur une création et une modification", () => {
    const item = createMenuItem(
      {
        ...menuItemToDraft(riz),
        name: "Riz de la maison",
        galleryImagePaths: ["/images/plats/riz-detail.webp", "  /images/plats/riz-service.webp  ", ""],
        ingredients: ["Riz", " tomate ", ""],
        allergens: ["Arachide"],
        dietaryTags: ["  Sans gluten  "],
      },
      {
        id: "PLAT-LOCAL-GALERIE",
        createdAt: "2026-12-05T09:00:00.000Z",
        categories: demoMenuCategories,
        existing: demoMenuItems,
      },
    );
    assert.deepEqual(item.galleryImagePaths, [
      "/images/plats/riz-detail.webp",
      "/images/plats/riz-service.webp",
    ]);
    assert.deepEqual(item.ingredients, ["Riz", "tomate"]);
    assert.deepEqual(item.allergens, ["Arachide"]);
    assert.deepEqual(item.dietaryTags, ["Sans gluten"]);

    const updated = updateMenuItem(
      item,
      {
        ...menuItemToDraft(item),
        galleryImagePaths: ["/images/plats/riz-corrige.webp"],
        allergens: ["Lait"],
      },
      {
        categories: demoMenuCategories,
        existing: [...demoMenuItems, item],
        updatedAt: "2026-12-05T10:00:00.000Z",
      },
    );
    assert.deepEqual(updated.galleryImagePaths, ["/images/plats/riz-corrige.webp"]);
    assert.deepEqual(updated.allergens, ["Lait"]);
    const legacyDraft = menuItemToDraft({
      ...riz,
      galleryImagePaths: undefined,
      ingredients: undefined,
      allergens: undefined,
      dietaryTags: undefined,
    });
    assert.deepEqual(legacyDraft.galleryImagePaths, []);
    assert.deepEqual(legacyDraft.ingredients, []);
  });

  it("modifie le prix et les options sans perdre l'état de disponibilité", () => {
    const draft = menuItemToDraft(brochettes);
    const updated = updateMenuItem(
      brochettes,
      { ...draft, unitPriceCents: 2000, prepMinutes: 30 },
      {
        categories: demoMenuCategories,
        existing: demoMenuItems,
        updatedAt: "2026-12-05T10:00:00.000Z",
      },
    );
    assert.equal(updated.unitPriceCents, 2000);
    assert.equal(updated.prepMinutes, 30);
    assert.equal(updated.availability, brochettes.availability);
    assert.equal(updated.availabilityHistory, brochettes.availabilityHistory);
    assert.equal(updated.updatedAt, "2026-12-05T10:00:00.000Z");
  });

  it("rend un plat indisponible seulement avec un motif et conserve l'historique", () => {
    assert.throws(
      () =>
        setItemAvailability(riz, {
          availability: "INDISPONIBLE",
          reason: " ",
          author: "Propriétaire",
          at: "2026-12-05T09:00:00.000Z",
        }),
      /motif/,
    );
    assert.throws(
      () =>
        setItemAvailability(riz, {
          availability: "DISPONIBLE",
          reason: "Déjà disponible",
          author: "Propriétaire",
          at: "2026-12-05T09:00:00.000Z",
        }),
      /déjà disponible/,
    );

    const unavailable = setItemAvailability(riz, {
      availability: "INDISPONIBLE",
      reason: "Rupture de poulet",
      author: "Caissière",
      at: "2026-12-05T09:00:00.000Z",
    });
    assert.equal(unavailable.availability, "INDISPONIBLE");
    assert.equal(unavailable.availabilityReason, "Rupture de poulet");
    assert.equal(unavailable.availabilityHistory.at(-1)?.author, "Caissière");
    assert.equal(unavailable.origin, riz.origin);

    const restored = setItemAvailability(unavailable, {
      availability: "DISPONIBLE",
      reason: "",
      author: "Propriétaire",
      at: "2026-12-05T10:00:00.000Z",
    });
    assert.equal(restored.availability, "DISPONIBLE");
    assert.equal(restored.availabilityReason, "");
    assert.equal(restored.availabilityHistory.length, unavailable.availabilityHistory.length + 1);
    assert.match(restored.availabilityHistory.at(-1)?.reason ?? "", /Remise en service/);
  });
});

describe("recherche, fusion et repères", () => {
  it("limite la sélection de commande aux catégories de la carte choisie", () => {
    const eveningCategory = {
      ...demoMenuCategories[0],
      id: "cat-soir",
      menuId: "carte-soir",
    };
    const eveningItem = {
      ...riz,
      id: "plat-soir",
      categoryId: eveningCategory.id,
    };
    const items = [...demoMenuItems, eveningItem];
    const categories = [...demoMenuCategories, eveningCategory];

    assert.deepEqual(itemsForMenu(items, categories, "carte-soir"), [eveningItem]);
    assert.deepEqual(itemsForMenu(items, categories, riz.categoryId), []);
    assert.deepEqual(itemsForMenu(items, categories, "menu-principal"), demoMenuItems);
  });

  it("fusionne les données locales au-dessus des exemples", () => {
    const override: CatalogItem = { ...riz, name: "Riz au poulet corrigé" };
    const merged = mergeMenuItems([override], demoMenuItems);
    assert.equal(merged.filter((item) => item.id === riz.id).length, 1);
    assert.equal(merged.find((item) => item.id === riz.id)?.name, "Riz au poulet corrigé");
    assert.equal(merged.length, demoMenuItems.length);
  });

  it("cherche sans tenir compte des accents et filtre catégorie et disponibilité", () => {
    assert.equal(searchMenuItems(demoMenuItems, "attieke").length, 1);
    assert.equal(searchMenuItems(demoMenuItems, "", { categoryId: "cat-boissons" }).length, 2);
    assert.equal(
      searchMenuItems(demoMenuItems, "", { availability: "INDISPONIBLE" }).length,
      1,
    );
    assert.equal(searchMenuItems(demoMenuItems, "", { categoryId: "cat-leger" })[0]?.id, salade.id);
  });

  it("trie les plats selon l'ordre des catégories puis le nom", () => {
    const sorted = sortMenuItems(demoMenuItems, demoMenuCategories);
    const categories = sorted.map((item) => item.categoryId);
    assert.equal(categories[0], "cat-plats");
    assert.equal(categories.at(-1), "cat-boissons");
  });

  it("calcule les repères de la carte", () => {
    const stats = menuItemStats(demoMenuItems);
    assert.equal(stats.total, demoMenuItems.length);
    assert.equal(stats.available + stats.unavailable, stats.total);
    assert.equal(stats.unavailable, 1);
    assert.equal(formatPrepMinutes(0), "Service immédiat");
    assert.equal(formatPrepMinutes(18), "18 min");
    assert.ok(optionChoiceCount(riz) >= 5);
    assert.equal(availabilityLabel("DISPONIBLE"), "Disponible");
    assert.equal(availabilityLabel("INDISPONIBLE"), "Indisponible");
  });
});
