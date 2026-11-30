import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildServiceJournal,
  orderTotalCents,
  serviceDay,
} from "../features/analytics/services/analytics-rules";
import type {
  JournalInput,
  ReportCashSession,
  ReportOrder,
  ReportPayment,
  ReportPaymentCorrection,
  ReportProductionRecord,
  ReportStockCount,
} from "../features/analytics/types/analytics.types";

const day = "2026-11-29";
const at = `${day}T10:00:00.000Z`;

function order(overrides: Partial<ReportOrder> = {}): ReportOrder {
  return {
    id: "CMD-1",
    createdAt: at,
    channel: "sur-place",
    statuses: {
      orderState: "CONFIRME",
      paymentState: "EN_ATTENTE",
    },
    lines: [
      {
        unitPriceCents: 1500,
        quantity: 2,
        options: [{ priceDeltaCents: 300 }],
      },
    ],
    ...overrides,
  };
}

function payment(overrides: Partial<ReportPayment> = {}): ReportPayment {
  return {
    id: "PAY-1",
    orderId: "CMD-1",
    method: "especes",
    amountCents: 3600,
    status: "CONFIRME_CAISSE",
    createdAt: at,
    ...overrides,
  };
}

function cashSession(overrides: Partial<ReportCashSession> = {}): ReportCashSession {
  return {
    id: "CASSE-1",
    openedAt: `${day}T07:00:00.000Z`,
    closedAt: `${day}T18:00:00.000Z`,
    status: "CLOTUREE",
    differenceCents: 0,
    countedAmountCents: 10000,
    theoreticalAmountCents: 10000,
    justification: "",
    ...overrides,
  };
}

function production(overrides: Partial<ReportProductionRecord> = {}): ReportProductionRecord {
  return {
    id: "PROD-1",
    serviceDate: day,
    serviceLabel: "Déjeuner",
    productName: "Riz au poulet",
    batch: { producedQuantity: 8 },
    declarations: [],
    ...overrides,
  };
}

function count(overrides: Partial<ReportStockCount> = {}): ReportStockCount {
  return {
    id: "INV-1",
    countedAt: `${day}T17:00:00.000Z`,
    lines: [],
    ...overrides,
  };
}

function input(overrides: Partial<JournalInput> = {}): JournalInput {
  return {
    orders: [],
    payments: [],
    corrections: [],
    cashSessions: [],
    productionRecords: [],
    stockCounts: [],
    ...overrides,
  };
}

describe("journal du service", () => {
  it("regroupe par jour de service à Porto-Novo", () => {
    assert.equal(serviceDay("2026-11-29T23:30:00.000Z"), "2026-11-30");
    assert.equal(serviceDay("2026-11-30T00:30:00.000Z"), "2026-11-30");
  });

  it("ne compte que les commandes confirmées et garde un total entier", () => {
    const journal = buildServiceJournal(
      input({
        orders: [
          order(),
          order({ id: "CMD-2", statuses: { orderState: "BROUILLON_LOCAL", paymentState: "EN_ATTENTE" } }),
          order({ id: "CMD-3", statuses: { orderState: "ANNULE", paymentState: "EN_ATTENTE" } }),
        ],
      }),
      day,
    );
    assert.equal(orderTotalCents(order()), 3600);
    assert.equal(journal.orders.confirmed, 1);
    assert.equal(journal.orders.drafts, 1);
    assert.equal(journal.orders.cancelled, 1);
    assert.equal(journal.orders.confirmedValueCents, 3600);
  });

  it("ne present pas un paiement en attente comme encaisse", () => {
    const journal = buildServiceJournal(
      input({
        payments: [
          payment(),
          payment({ id: "PAY-2", method: "mobile-money", status: "EN_ATTENTE", amountCents: 2500 }),
          payment({ id: "PAY-3", method: "carte", status: "REMBOURSEE", amountCents: 1200 }),
          payment({ id: "PAY-4", status: "ECHOUEE", amountCents: 900 }),
        ],
      }),
      day,
    );
    assert.equal(journal.payments.confirmedCents, 3600);
    assert.equal(journal.payments.pendingCents, 2500);
    assert.equal(journal.payments.refundedCents, 1200);
    assert.equal(journal.payments.failedCents, 900);
    assert.equal(journal.payments.byMethod.find((item) => item.method === "especes")?.confirmedCents, 3600);
    assert.equal(journal.payments.byMethod.find((item) => item.method === "mobile-money")?.pendingCents, 2500);
    assert.ok(journal.alerts.some((alert) => alert.label === "Encaissements en attente"));
  });

  it("conserve les corrections sans ecraser le paiement d'origine", () => {
    const correction: ReportPaymentCorrection = {
      id: "COR-1",
      paymentId: "PAY-1",
      kind: "REMBOURSEMENT",
      amountCents: 1000,
      reason: "Retour client",
      author: "Caissière",
      createdAt: at,
    };
    const journal = buildServiceJournal(input({ payments: [payment()], corrections: [correction] }), day);
    assert.equal(journal.corrections.count, 1);
    assert.equal(journal.corrections.amountCents, 1000);
    assert.ok(journal.entries.some((entry) => entry.label === "Corrections tracées"));
  });

  it("signale un ecart de caisse non justifie", () => {
    const journal = buildServiceJournal(
      input({ cashSessions: [cashSession({ differenceCents: 250, justification: "" })] }),
      day,
    );
    assert.equal(journal.cash.uncheckedDifferences, 1);
    assert.ok(journal.alerts.some((alert) => alert.tone === "danger"));
    const justified = buildServiceJournal(
      input({ cashSessions: [cashSession({ differenceCents: 250, justification: "Monnaie comptée à deux" })] }),
      day,
    );
    assert.equal(justified.cash.uncheckedDifferences, 0);
  });

  it("ne reclassifie pas l'invendu suivi en perte", () => {
    const journal = buildServiceJournal(
      input({
        productionRecords: [
          production({
            declarations: [
              { id: "DEC-1", quantity: 2, disposition: "SUIVI_INVENDU", reason: "OVERPRODUCTION" },
              { id: "DEC-2", quantity: 1, disposition: "PERTE", reason: "SPOILAGE" },
            ],
          }),
        ],
      }),
      day,
    );
    assert.equal(journal.production.preparedQuantity, 8);
    assert.equal(journal.production.trackedUnsoldQuantity, 2);
    assert.equal(journal.production.lostQuantity, 1);
  });

  it("isole les ecarts d'inventaire non expliques", () => {
    const journal = buildServiceJournal(
      input({
        stockCounts: [
          count({
            lines: [
              { differenceBaseUnits: -2, explained: false, estimatedValueCents: 1400 },
              { differenceBaseUnits: 3, explained: true, estimatedValueCents: 2100 },
            ],
          }),
        ],
      }),
      day,
    );
    assert.equal(journal.stock.unexplainedLines, 1);
    assert.equal(journal.stock.unexplainedValueCents, 1400);
  });

  it("dit explicitement quand un jour n'a aucune ecriture", () => {
    const journal = buildServiceJournal(input(), day);
    assert.deepEqual(Object.values(journal.completeness), [false, false, false, false, false]);
    assert.equal(journal.alerts[0]?.label, "Jour sans écriture locale");
    assert.equal(journal.entries.length, 0);
  });

  it("refuse un montant non entier", () => {
    assert.throws(
      () => buildServiceJournal(input({ payments: [payment({ amountCents: 10.5 })] }), day),
      /entier/,
    );
  });
});
