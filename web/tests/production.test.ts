import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { OrderDraft } from "../features/orders/types/order-draft";
import { demoOrders } from "../features/orders/services/demo-orders";
import {
  buildPreparationRows,
  calculateProductionSummary,
  calculateSuggestedQuantity,
  createAnticipatedPlan,
  createProductionRecord,
  projectProductionSummary,
  serviceDateFromTimestamp,
  serviceLabelFromTimestamp,
} from "../features/production/services/production-rules";
import type {
  LeftoverDeclarationView,
  ProductionBatchView,
  ProductionLinkView,
  ProductionPlanView,
} from "../features/production/types/production.types";

const plan: ProductionPlanView = {
  id: "plan-test",
  productId: "plat-test",
  productName: "Plat test",
  serviceDate: "2026-11-29",
  serviceLabel: "Déjeuner",
  suggestedQuantity: 4,
  targetQuantity: 10,
  capacityLimit: null,
  confirmedAt: "2026-11-29T09:00:00.000Z",
};

function makeOrder(id: string, state: OrderDraft["statuses"]["orderState"], quantity: number, itemId = "plat-test"): OrderDraft {
  return {
    id,
    idempotencyKey: `${id}-key`,
    customerLabel: `Client ${id}`,
    channel: "sur-place",
    currency: "XOF",
    lines: [
      {
        id: `${id}-ligne`,
        itemId,
        nameSnapshot: "Nom figé au moment de la commande",
        unitPriceCents: 1500,
        quantity,
        options: [
          {
            groupId: "sauce",
            groupLabel: "Sauce",
            choiceId: "piquante",
            choiceLabel: "Piquante",
            priceDeltaCents: 0,
          },
        ],
        instruction: "Sauce à part",
      },
    ],
    instruction: "",
    createdAt: "2026-11-29T10:00:00.000Z",
    statuses: {
      orderState: state,
      preparationState: "A_PREPARER",
      fulfilmentState: "NON_PREVUE",
      paymentState: "EN_ATTENTE",
    },
    history: [],
  };
}

function link(
  id: string,
  batchId: string,
  orderId: string,
  reservedQuantity: number,
  soldQuantity: number,
): ProductionLinkView {
  return {
    id,
    batchId,
    orderId,
    orderItemId: `${orderId}-ligne`,
    customerLabel: `Client ${orderId}`,
    reservedQuantity,
    soldQuantity,
    options: [],
    instruction: "Instruction de la ligne",
  };
}

function batch(id: string, producedQuantity: number): ProductionBatchView {
  return {
    id,
    planId: plan.id,
    productId: plan.productId,
    lotCode: null,
    producedQuantity,
    preparedAt: "2026-11-29T10:00:00.000Z",
    bestBeforeAt: null,
  };
}

function declaration(
  id: string,
  batchId: string,
  quantity: number,
  disposition: LeftoverDeclarationView["disposition"],
): LeftoverDeclarationView {
  return {
    id,
    batchId,
    quantity,
    disposition,
    reason: disposition === "PERTE" ? "SPOILAGE" : "OVERPRODUCTION",
    declaredAt: "2026-11-29T11:00:00.000Z",
    local: false,
  };
}

describe("production et préparation", () => {
  it("regroupe plusieurs commandes confirmées et exclut brouillons et annulations", () => {
    const orders = [
      makeOrder("CMD-A", "CONFIRME", 2),
      makeOrder("CMD-B", "CONFIRME", 3),
      makeOrder("CMD-C", "BROUILLON_LOCAL", 5),
      makeOrder("CMD-D", "ANNULE", 4),
      makeOrder("CMD-E", "CONFIRME", 1, "autre-produit"),
    ];

    assert.equal(calculateSuggestedQuantity(orders, "plat-test", "2026-11-29", "Déjeuner"), 5);
    assert.equal(calculateSuggestedQuantity(demoOrders, "plat-riz-poulet", "2026-11-29", "Déjeuner"), 2);
    assert.equal(serviceDateFromTimestamp("2026-11-29T10:15:00.000Z"), "2026-11-29");
    assert.equal(serviceLabelFromTimestamp("2026-11-29T10:15:00.000Z"), "Déjeuner");
  });

  it("conserve une production anticipée sans commande", () => {
    const anticipated = createAnticipatedPlan({
      id: "plan-anticipe",
      idempotencyKey: "cle-anticipe",
      productId: "plat-test",
      productName: "Plat test",
      serviceDate: "2026-11-29",
      serviceLabel: "Déjeuner",
      targetQuantity: 6,
      createdAt: "2026-11-29T09:10:00.000Z",
    });
    const summary = calculateProductionSummary({
      plan: anticipated,
      batches: [],
      links: [],
      declarations: [],
    });

    assert.equal(summary.suggestedQuantity, 0);
    assert.equal(summary.anticipated, true);
    assert.equal(summary.toPrepareQuantity, 6);
    assert.equal(summary.remainingQuantity, 0);
  });

  it("distingue prévu, préparé, vendu, restant, réservé, invendu et perte", () => {
    const summary = calculateProductionSummary({
      plan,
      batches: [batch("lot-a", 8)],
      links: [link("aff-a", "lot-a", "CMD-A", 4, 2)],
      declarations: [declaration("dec-a", "lot-a", 1, "SUIVI_INVENDU"), declaration("dec-b", "lot-a", 1, "PERTE")],
    });

    assert.equal(summary.targetQuantity, 10);
    assert.equal(summary.preparedQuantity, 8);
    assert.equal(summary.soldQuantity, 2);
    assert.equal(summary.reservedQuantity, 4);
    assert.equal(summary.reservedPendingQuantity, 2);
    assert.equal(summary.unsoldQuantity, 1);
    assert.equal(summary.lostQuantity, 1);
    assert.equal(summary.remainingQuantity, 5);
    assert.equal(summary.toReviewQuantity, 2);
    assert.equal(summary.toPrepareQuantity, 2);
    assert.deepEqual(summary.sourceOrderIds, ["CMD-A"]);
  });

  it("ne transforme pas automatiquement un restant en perte", () => {
    const summary = calculateProductionSummary({
      plan,
      batches: [batch("lot-b", 8)],
      links: [link("aff-b", "lot-b", "CMD-A", 2, 0)],
      declarations: [],
    });

    assert.equal(summary.lostQuantity, 0);
    assert.equal(summary.remainingQuantity, 8);
    assert.equal(summary.toReviewQuantity, 6);
  });

  it("conserve les personnalisations de la ligne commande jusqu’à la préparation", () => {
    const order = makeOrder("CMD-A", "CONFIRME", 2);
    const rows = buildPreparationRows([link("aff-c", "lot-b", "CMD-A", 2, 0)], [order], "Nom du catalogue");

    assert.equal(rows[0]?.productName, "Nom figé au moment de la commande");
    assert.equal(rows[0]?.instruction, "Sauce à part");
    assert.equal(rows[0]?.options[0]?.choiceLabel, "Piquante");
    assert.equal(rows[0]?.preserved, true);

    rows[0]?.options.push({
      groupId: "sauce",
      groupLabel: "Sauce",
      choiceId: "douce",
      choiceLabel: "Douce",
      priceDeltaCents: 0,
    });
    assert.equal(order.lines[0]?.options.length, 1);
  });

  it("regroupe plusieurs commandes dans un lot et répartit une commande sur deux lots", () => {
    const summary = calculateProductionSummary({
      plan,
      batches: [batch("lot-a", 6), batch("lot-b", 4)],
      links: [
        link("aff-a", "lot-a", "CMD-A", 2, 0),
        link("aff-b", "lot-a", "CMD-B", 3, 0),
        link("aff-c", "lot-b", "CMD-A", 1, 0),
      ],
      declarations: [],
    });

    assert.equal(summary.preparedQuantity, 10);
    assert.equal(summary.reservedQuantity, 6);
    assert.deepEqual(summary.sourceOrderIds, ["CMD-A", "CMD-B"]);
  });

  it("valide une saisie entière et refuse une déclaration supérieure au restant", () => {
    const record = createProductionRecord({
      id: "lot-new",
      idempotencyKey: "cle-unique",
      plan,
      quantity: 4,
      preparedAt: "2026-11-29T10:30:00.000Z",
      lotCode: "LOT-NEW",
      bestBeforeAt: "",
      declaration: { quantity: 2, disposition: "SUIVI_INVENDU", reason: "OVERPRODUCTION" },
      availableToReview: 1,
      createdAt: "2026-11-29T10:40:00.000Z",
    });

    assert.equal(record.batch.producedQuantity, 4);
    assert.equal(record.declarations[0]?.quantity, 2);
    assert.throws(
      () =>
        createProductionRecord({
          id: "lot-refuse",
          idempotencyKey: "cle-refuse",
          plan,
          quantity: 4,
          preparedAt: "2026-11-29T10:30:00.000Z",
          lotCode: "",
          bestBeforeAt: "",
          declaration: { quantity: 6, disposition: "PERTE", reason: "SPOILAGE" },
          availableToReview: 1,
          createdAt: "2026-11-29T10:40:00.000Z",
        }),
      /dépasse le restant disponible/,
    );
    assert.throws(
      () =>
        createProductionRecord({
          id: "lot-decimal",
          idempotencyKey: "cle-decimal",
          plan,
          quantity: 2.5,
          preparedAt: "2026-11-29T10:30:00.000Z",
          lotCode: "",
          bestBeforeAt: "",
          declaration: null,
          availableToReview: 0,
          createdAt: "2026-11-29T10:40:00.000Z",
        }),
      /nombre entier positif/,
    );
  });

  it("projette séparément un invendu suivi et une perte déclarée", () => {
    const base = calculateProductionSummary({
      plan,
      batches: [batch("lot-a", 8)],
      links: [link("aff-a", "lot-a", "CMD-A", 4, 0)],
      declarations: [],
    });

    assert.deepEqual(projectProductionSummary(base, 4, null), {
      preparedQuantity: 12,
      remainingQuantity: 12,
      toReviewQuantity: 8,
    });
    assert.deepEqual(projectProductionSummary(base, 4, { quantity: 2, disposition: "SUIVI_INVENDU" }), {
      preparedQuantity: 12,
      remainingQuantity: 12,
      toReviewQuantity: 6,
    });
    assert.deepEqual(projectProductionSummary(base, 4, { quantity: 2, disposition: "PERTE" }), {
      preparedQuantity: 12,
      remainingQuantity: 10,
      toReviewQuantity: 6,
    });
  });
});
