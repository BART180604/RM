import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  computeVariance,
  createInventoryCount,
  formatQuantity,
  readStock,
  recipeCostCents,
  recordMovement,
  theoreticalStock,
} from "../features/inventory/services/inventory-rules";
import type { Ingredient, StockMovement } from "../features/inventory/types/inventory.types";

function ingredient(overrides: Partial<Ingredient> = {}): Ingredient {
  return {
    id: "ING-1",
    name: "Riz",
    unit: "g",
    category: "Secs",
    thresholdBaseUnits: 2000,
    costPerUnitCents: 1,
    supplier: "Fournisseur",
    active: true,
    origin: "local",
    ...overrides,
  };
}

function movement(deltaBaseUnits: number): StockMovement {
  return {
    id: `MOV-${Math.abs(deltaBaseUnits)}`,
    ingredientId: "ING-1",
    type: deltaBaseUnits >= 0 ? "ENTREE" : "CONSOMMATION",
    deltaBaseUnits,
    reason: "Mouvement de test",
    actor: "Exploitant",
    at: "2026-11-30T08:00:00.000Z",
    origin: "local",
  };
}

describe("registre de stock", () => {
  it("calcule le stock théorique par somme de mouvements", () => {
    assert.equal(theoreticalStock("ING-1", [movement(5000), movement(-3200)]), 1800);
    assert.equal(formatQuantity(1800, "g").replace(/\u202f/g, " "), "1 800 g");
  });

  it("distingue seuil bas, rupture et incohérence", () => {
    assert.equal(readStock(ingredient(), [movement(1800)]).status, "BAS");
    assert.equal(readStock(ingredient(), []).status, "RUPTURE");
    assert.equal(readStock(ingredient(), [movement(-100)]).status, "INCOHERENT");
    assert.equal(readStock(ingredient(), [movement(5000)]).status, "OK");
  });

  it("enregistre une consommation en négatif et exige un motif", () => {
    const recorded = recordMovement({
      id: "MOV-LOCAL-1",
      ingredientId: "ING-1",
      type: "CONSOMMATION",
      deltaBaseUnits: 450,
      reason: "Service du midi",
      actor: "Cuisinière",
      at: "2026-11-30T12:00:00.000Z",
    });
    assert.equal(recorded.deltaBaseUnits, -450);
    assert.throws(
      () =>
        recordMovement({
          id: "MOV-LOCAL-2",
          ingredientId: "ING-1",
          type: "PERTE",
          deltaBaseUnits: 450,
          reason: "",
          actor: "Cuisinière",
          at: "2026-11-30T12:00:00.000Z",
        }),
      /motif/,
    );
  });

  it("refuse un comptage sans motif quand un écart existe", () => {
    const lines = [{ ingredientId: "ING-1", countedBaseUnits: 1500, note: "" }];
    assert.throws(
      () =>
        createInventoryCount({
          id: "INV-LOCAL-1",
          countedAt: "2026-11-30T18:00:00.000Z",
          actor: "Exploitant",
          lines,
          ingredients: [ingredient()],
          movements: [movement(2000)],
        }),
      /Expliquez l'écart/,
    );
  });

  it("conserve un comptage expliqué sans modifier le stock théorique", () => {
    const ingredients = [ingredient()];
    const movements = [movement(2000)];
    const lines = [
      { ingredientId: "ING-1", countedBaseUnits: 1700, note: "Riz utilisé en cuisine" },
    ];
    const count = createInventoryCount({
      id: "INV-LOCAL-2",
      countedAt: "2026-11-30T18:00:00.000Z",
      actor: "Exploitant",
      lines,
      ingredients,
      movements,
    });
    assert.equal(count.origin, "local");
    assert.equal(theoreticalStock("ING-1", movements), 2000);
    const [variance] = computeVariance(lines, ingredients, movements);
    assert.equal(variance.differenceBaseUnits, -300);
    assert.equal(variance.estimatedValueCents, 300);
    assert.equal(variance.explained, true);
  });

  it("calcule un coût de recette entier en XOF", () => {
    const recipe = {
      id: "REC-1",
      name: "Riz",
      servings: 4,
      items: [{ ingredientId: "ING-1", quantityBaseUnits: 250 }],
      note: "",
      origin: "local" as const,
    };
    assert.equal(recipeCostCents(recipe, [ingredient()]), 250);
    assert.throws(
      () => recipeCostCents(recipe, [ingredient({ costPerUnitCents: 1.5 })]),
      /unités entières/,
    );
  });
});
