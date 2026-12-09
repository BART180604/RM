import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { CashSession } from "../features/cash/types/cash.types";
import type { Delivery } from "../features/deliveries/types/deliveries.types";
import type { Ingredient, InventoryState, StockMovement } from "../features/inventory/types/inventory.types";
import type { OrderDraft } from "../features/orders/types/order-draft";
import type { Payment } from "../features/payments/types/payments.types";
import type { ProductionPlanDraft, ProductionRecord } from "../features/production/types/production.types";
import {
  buildDashboardSnapshot,
  type DashboardInput,
} from "../features/analytics/services/dashboard-rules";

const AT = "2026-12-09T10:00:00.000Z";

function order(overrides: Partial<OrderDraft> = {}): OrderDraft {
  return {
    id: "CMD-1",
    idempotencyKey: "key-1",
    customerLabel: "Client",
    channel: "sur-place",
    currency: "XOF",
    lines: [],
    instruction: "",
    createdAt: AT,
    statuses: {
      orderState: "BROUILLON_LOCAL",
      preparationState: "NON_TRANSMISE",
      fulfilmentState: "NON_PREVUE",
      paymentState: "EN_ATTENTE",
    },
    history: [],
    ...overrides,
  };
}

function payment(overrides: Partial<Payment> = {}): Payment {
  return {
    id: "PAY-1",
    orderId: "CMD-1",
    orderLabel: "CMD-1",
    idempotencyKey: "pay-key-1",
    method: "especes",
    amountCents: 5000,
    currency: "XOF",
    status: "CONFIRME_CAISSE",
    reference: "",
    provider: null,
    createdAt: AT,
    confirmedAt: AT,
    history: [],
    ...overrides,
  };
}

function plan(overrides: Partial<ProductionPlanDraft> = {}): ProductionPlanDraft {
  return {
    id: "PLAN-1",
    productId: "PLAT-1",
    productName: "Poulet braisé",
    serviceDate: "2026-12-09",
    serviceLabel: "Déjeuner",
    suggestedQuantity: 8,
    targetQuantity: 10,
    capacityLimit: null,
    confirmedAt: null,
    idempotencyKey: "plan-key-1",
    local: true,
    createdAt: AT,
    ...overrides,
  };
}

function productionRecord(overrides: Partial<ProductionRecord> = {}): ProductionRecord {
  return {
    id: "PROD-1",
    idempotencyKey: "prod-key-1",
    planId: "PLAN-1",
    productId: "PLAT-1",
    productName: "Poulet braisé",
    serviceDate: "2026-12-09",
    serviceLabel: "Déjeuner",
    batch: {
      id: "LOT-1",
      planId: "PLAN-1",
      productId: "PLAT-1",
      lotCode: null,
      producedQuantity: 6,
      preparedAt: AT,
      bestBeforeAt: null,
    },
    declarations: [
      {
        id: "DECL-1",
        batchId: "LOT-1",
        quantity: 2,
        disposition: "SUIVI_INVENDU",
        reason: "OVERPRODUCTION",
        declaredAt: AT,
        local: true,
      },
      {
        id: "DECL-2",
        batchId: "LOT-1",
        quantity: 1,
        disposition: "PERTE",
        reason: "SPOILAGE",
        declaredAt: AT,
        local: true,
      },
    ],
    createdAt: AT,
    ...overrides,
  };
}

function delivery(overrides: Partial<Delivery> = {}): Delivery {
  return {
    id: "LIV-1",
    orderId: "CMD-1",
    orderLabel: "CMD-1",
    customerLabel: "Client",
    phone: "",
    address: "",
    landmark: "",
    destinationType: "autre",
    slotLabel: "",
    status: "A_AFFECTER",
    assignedTo: "",
    paymentOnDeliveryCents: 0,
    currency: "XOF",
    createdAt: AT,
    timeline: [],
    ...overrides,
  };
}

function session(overrides: Partial<CashSession> = {}): CashSession {
  return {
    id: "CAISSE-1",
    openedAt: AT,
    openedBy: "Propriétaire",
    openingAmountCents: 10000,
    currency: "XOF",
    status: "CLOTUREE",
    movements: [],
    closedAt: AT,
    countedAmountCents: 9500,
    theoreticalAmountCents: 10000,
    differenceCents: -500,
    justification: "",
    ...overrides,
  };
}

function ingredient(overrides: Partial<Ingredient> = {}): Ingredient {
  return {
    id: "ING-1",
    name: "Riz",
    unit: "g",
    category: "Céréales",
    thresholdBaseUnits: 500,
    costPerUnitCents: 2,
    supplier: "",
    active: true,
    origin: "demo",
    ...overrides,
  };
}

function movement(deltaBaseUnits: number, ingredientId = "ING-1"): StockMovement {
  return {
    id: `MVT-${ingredientId}-${deltaBaseUnits}`,
    ingredientId,
    type: "ENTREE",
    deltaBaseUnits,
    reason: "test",
    actor: "Propriétaire",
    at: AT,
    origin: "demo",
  };
}

function inventory(overrides: Partial<InventoryState> = {}): InventoryState {
  return {
    ingredients: [],
    movements: [],
    counts: [],
    recipes: [],
    ...overrides,
  };
}

function input(overrides: Partial<DashboardInput> = {}): DashboardInput {
  return {
    orders: [],
    payments: [],
    productionPlans: [],
    productionRecords: [],
    deliveries: [],
    inventory: inventory(),
    cashSessions: [],
    ...overrides,
  };
}

describe("tableau de bord", () => {
  it("compte les commandes sans fusionner les dimensions", () => {
    const snapshot = buildDashboardSnapshot(
      input({
        orders: [
          order({ id: "CMD-1", statuses: { orderState: "BROUILLON_LOCAL", preparationState: "A_PREPARER", fulfilmentState: "NON_PREVUE", paymentState: "EN_ATTENTE" } }),
          order({ id: "CMD-2", statuses: { orderState: "CONFIRME", preparationState: "EN_PREPARATION", fulfilmentState: "NON_PREVUE", paymentState: "CONFIRME_CAISSE" } }),
          order({ id: "CMD-3", statuses: { orderState: "ANNULE", preparationState: "NON_TRANSMISE", fulfilmentState: "NON_PREVUE", paymentState: "EN_ATTENTE" } }),
        ],
      }),
    );
    assert.deepEqual(snapshot.orders, {
      total: 3,
      drafts: 1,
      confirmed: 1,
      cancelled: 1,
      toPrepare: 2,
      toHandle: 2,
    });
  });

  it("additionne la production par nature, sans revente automatique", () => {
    const snapshot = buildDashboardSnapshot(
      input({ productionPlans: [plan()], productionRecords: [productionRecord()] }),
    );
    assert.deepEqual(snapshot.production, {
      plannedQuantity: 10,
      preparedQuantity: 6,
      remainingQuantity: 2,
      lostQuantity: 1,
    });
  });

  it("sépare les encaissements confirmés, en attente et échoués", () => {
    const snapshot = buildDashboardSnapshot(
      input({
        payments: [
          payment({ id: "PAY-1", amountCents: 5000, status: "CONFIRME_CAISSE" }),
          payment({ id: "PAY-2", amountCents: 3000, status: "CONFIRME_PROVIDER", method: "mobile-money" }),
          payment({ id: "PAY-3", amountCents: 2000, status: "EN_ATTENTE", method: "mobile-money" }),
          payment({ id: "PAY-4", amountCents: 700, status: "ECHOUEE" }),
        ],
      }),
    );
    assert.deepEqual(snapshot.payments, {
      confirmedCents: 8000,
      pendingCents: 2000,
      registeredCents: 10000,
      failedCents: 700,
    });
  });

  it("compte les livraisons par état", () => {
    const snapshot = buildDashboardSnapshot(
      input({
        deliveries: [
          delivery({ id: "LIV-1", status: "A_AFFECTER" }),
          delivery({ id: "LIV-2", status: "EN_ROUTE" }),
          delivery({ id: "LIV-3", status: "INCIDENT" }),
          delivery({ id: "LIV-4", status: "LIVREE" }),
        ],
      }),
    );
    assert.deepEqual(snapshot.deliveries, {
      total: 4,
      toAssign: 1,
      enRoute: 1,
      delivered: 1,
      incident: 1,
    });
  });

  it("ne retient un écart de caisse que s'il est non justifié", () => {
    const snapshot = buildDashboardSnapshot(
      input({
        cashSessions: [
          session({ id: "C1", differenceCents: -500, justification: "" }),
          session({ id: "C2", differenceCents: 900, justification: "Erreur de rendu" }),
          session({ id: "C3", status: "OUVERTE", closedAt: null, differenceCents: null, countedAmountCents: null }),
        ],
      }),
    );
    assert.equal(snapshot.cash.openSessions, 1);
    assert.equal(snapshot.cash.unexplainedVarianceCents, 500);
  });

  it("classe le stock sans prendre le théorique pour un comptage", () => {
    const snapshot = buildDashboardSnapshot(
      input({
        inventory: inventory({
          ingredients: [
            ingredient({ id: "ING-1" }),
            ingredient({ id: "ING-2" }),
            ingredient({ id: "ING-3" }),
            ingredient({ id: "ING-4", active: false }),
          ],
          movements: [movement(0, "ING-1"), movement(200, "ING-2"), movement(-10, "ING-3")],
        }),
      }),
    );
    assert.deepEqual(snapshot.stock, { low: 1, out: 1, incoherent: 1 });
  });

  it("compose les alertes à partir des signaux réels", () => {
    const snapshot = buildDashboardSnapshot(
      input({
        payments: [payment({ status: "EN_ATTENTE" })],
        deliveries: [delivery({ status: "INCIDENT" })],
        cashSessions: [session({ differenceCents: -500, justification: "" })],
      }),
    );
    assert.deepEqual(
      snapshot.alerts.map((alert) => alert.id),
      ["delivery-incident", "cash-variance", "payments-pending"],
    );
  });

  it("propose les prochaines actions dans l'ordre du service", () => {
    const snapshot = buildDashboardSnapshot(
      input({
        orders: [order({ id: "CMD-1" })],
        deliveries: [delivery({ status: "A_AFFECTER" })],
        cashSessions: [session({ status: "OUVERTE", closedAt: null, differenceCents: null })],
      }),
    );
    assert.deepEqual(
      snapshot.actions.map((action) => action.id),
      ["orders-confirm", "deliveries-assign", "cash-close"],
    );
    assert.equal(snapshot.actions[0].featured, true);
  });

  it("propose d'ouvrir la caisse et de prendre une commande quand tout est vide", () => {
    const snapshot = buildDashboardSnapshot(input());
    assert.deepEqual(
      snapshot.actions.map((action) => action.id),
      ["orders-new", "cash-open"],
    );
    assert.deepEqual(snapshot.alerts, []);
  });
});
