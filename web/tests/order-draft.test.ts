import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { findCatalogItem } from "../features/catalog/services/catalog.service";
import {
  buildOrderLine,
  buildPreparationTicket,
  calculateOrderTotalCents,
  createOrderDraft,
  formatAmount,
  validateOptionSelections,
} from "../features/orders/services/order-draft";

const item = findCatalogItem("plat-riz-poulet");

if (!item) {
  throw new Error("Catalogue de démonstration introuvable.");
}

describe("brouillon de commande", () => {
  it("conserve le nom et le prix de la ligne au moment de la commande", () => {
    const line = buildOrderLine({
      id: "ligne-1",
      item,
      quantity: 2,
      selections: [
        {
          groupId: "accompagnement",
          groupLabel: "Accompagnement",
          choiceId: "attieke",
          choiceLabel: "Attiéké",
          priceDeltaCents: 300,
        },
      ],
      instruction: "Sauce à part",
    });

    assert.equal(line.nameSnapshot, "Riz au poulet");
    assert.deepEqual(line.imagePathsSnapshot, [
      "/images/chicken-braise-demo-rice.jpg",
      "/images/chicken-braise-demo-plate.jpg",
      "/images/chicken-braise-demo-leg.jpg",
    ]);
    assert.equal(line.unitPriceCents, 1500);
    assert.equal(line.instruction, "Sauce à part");
  });

  it("calcule un total entier sans flottant", () => {
    const line = buildOrderLine({
      id: "ligne-2",
      item,
      quantity: 2,
      selections: [
        {
          groupId: "accompagnement",
          groupLabel: "Accompagnement",
          choiceId: "attieke",
          choiceLabel: "Attiéké",
          priceDeltaCents: 300,
        },
        {
          groupId: "extra",
          groupLabel: "Suppléments",
          choiceId: "viande",
          choiceLabel: "Viande supplémentaire",
          priceDeltaCents: 1000,
        },
      ],
      instruction: "",
    });

    assert.equal(calculateOrderTotalCents([line]), 5600);
    assert.equal(formatAmount(5600, "XOF").replace(/\s/g, ""), "5600F");
  });

  it("refuse une option obligatoire manquante", () => {
    assert.throws(
      () => validateOptionSelections(item, []),
      /Sélectionnez au moins 1 choix dans Accompagnement/,
    );
  });

  it("refuse trop de choix dans un groupe", () => {
    assert.throws(
      () =>
        validateOptionSelections(item, [
          {
            groupId: "accompagnement",
            groupLabel: "Accompagnement",
            choiceId: "riz",
            choiceLabel: "Riz",
            priceDeltaCents: 0,
          },
          {
            groupId: "accompagnement",
            groupLabel: "Accompagnement",
            choiceId: "attieke",
            choiceLabel: "Attiéké",
            priceDeltaCents: 300,
          },
        ]),
      /Sélectionnez au plus 1 choix dans Accompagnement/,
    );
  });

  it("maintient quatre états indépendants et un ticket exact", () => {
    const line = buildOrderLine({
      id: "ligne-3",
      item,
      quantity: 1,
      selections: [
        {
          groupId: "accompagnement",
          groupLabel: "Accompagnement",
          choiceId: "riz",
          choiceLabel: "Riz",
          priceDeltaCents: 0,
        },
      ],
      instruction: "Sans piment",
    });
    const draft = createOrderDraft({
      id: "CMD-TEST",
      idempotencyKey: "cle-test",
      customerLabel: "Comptoir",
      channel: "sur-place",
      lines: [line],
      instruction: "Appeler à la caisse",
      createdAt: "2026-11-29T10:00:00.000Z",
    });

    assert.deepEqual(draft.statuses, {
      orderState: "BROUILLON_LOCAL",
      preparationState: "NON_TRANSMISE",
      fulfilmentState: "NON_PREVUE",
      paymentState: "EN_ATTENTE",
    });

    const ticket = buildPreparationTicket(draft);
    assert.equal(ticket.lines[0]?.instruction, "Sans piment");
    assert.equal(ticket.instruction, "Appeler à la caisse");
    assert.equal(ticket.totalCents, 1500);
  });
});
