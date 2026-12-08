import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Payment } from "../features/payments/types/payments.types";
import {
  calculateCorrectedCents,
  calculateRemainingCents,
  createPayment,
  createPaymentCorrection,
  registerTotals,
  validateAllocations,
  visiblePaymentOutcome,
} from "../features/payments/services/payment-rules";

function cashPayment(amountCents: number): Payment {
  return createPayment({
    id: `cash-${amountCents}`,
    orderId: "CMD-TEST",
    orderLabel: "CMD-TEST",
    idempotencyKey: `cash-${amountCents}-key`,
    method: "especes",
    amountCents,
    currency: "XOF",
    reference: "",
    provider: null,
    createdAt: "2026-11-30T09:00:00.000Z",
  });
}

function providerPayment(amountCents: number, status: Payment["status"] = "EN_ATTENTE"): Payment {
  const payment = createPayment({
    id: `provider-${amountCents}`,
    orderId: "CMD-TEST",
    orderLabel: "CMD-TEST",
    idempotencyKey: `provider-${amountCents}-key`,
    method: "mobile-money",
    amountCents,
    currency: "XOF",
    reference: "TXN-123",
    provider: "mobile-money-demo",
    createdAt: "2026-11-30T09:05:00.000Z",
  });
  return { ...payment, status };
}

describe("encaissement et répartition", () => {
  it("accepte plusieurs moyens de paiement sans flottant", () => {
    const allocations = validateAllocations(
      2000,
      [
        { method: "especes", amountCents: 1200, reference: "" },
        { method: "mobile-money", amountCents: 800, reference: "TXN-123" },
      ],
      "XOF",
    );
    assert.equal(allocations.reduce((sum, allocation) => sum + allocation.amountCents, 0), 2000);
    assert.equal(visiblePaymentOutcome(2000, [cashPayment(1200), providerPayment(800)], "XOF"), "EN_ATTENTE");
  });

  it("ne clôture pas une commande avec un paiement électronique en attente", () => {
    const payments = [cashPayment(2000), providerPayment(500)];
    assert.equal(calculateRemainingCents(2000, payments, "XOF"), 0);
    assert.equal(visiblePaymentOutcome(2000, payments, "XOF"), "EN_ATTENTE");
  });

  it("n'affiche un règlement prestataire qu'après confirmation serveur", () => {
    const payments = [cashPayment(1200), providerPayment(800, "CONFIRME_PROVIDER")];
    assert.equal(visiblePaymentOutcome(2000, payments, "XOF"), "CONFIRME_PROVIDER");
  });

  it("refuse un montant non entier", () => {
    assert.throws(
      () => validateAllocations(2000, [{ method: "especes", amountCents: 12.5, reference: "" }], "XOF"),
      /unités entières/,
    );
  });

  it("conserve le paiement d'origine et trace la correction", () => {
    const payment = cashPayment(1500);
    const correction = createPaymentCorrection({
      id: "correction-1",
      payment,
      kind: "REMBOURSEMENT",
      amountCents: 500,
      reason: "Erreur de montant saisie",
      author: "Caissière pilote",
      createdAt: "2026-11-30T10:00:00.000Z",
    });
    assert.equal(payment.amountCents, 1500);
    assert.equal(payment.status, "CONFIRME_CAISSE");
    assert.equal(correction.paymentId, payment.id);
    assert.equal(correction.reason, "Erreur de montant saisie");
    assert.equal(calculateCorrectedCents(payment, [correction]), 500);
  });
});

describe("totaux du registre de caisse", () => {
  it("additionne des montants entiers en séparant confirmé et en attente", () => {
    const totals = registerTotals([
      { totalCents: 5000, payments: [cashPayment(5000)] },
      { totalCents: 5000, payments: [cashPayment(2000), providerPayment(1000)] },
    ]);
    assert.equal(totals.orderCount, 2);
    assert.equal(totals.totalCents, 10000);
    assert.equal(totals.coveredCents, 7000);
    assert.equal(totals.pendingCents, 1000);
    assert.equal(totals.remainingCents, 3000);
    assert.equal(totals.settledOrders, 1);
    assert.equal(totals.partialOrders, 1);
    assert.equal(totals.unpaidOrders, 0);
    assert.equal(totals.anomalies, 0);
  });

  it("compte une commande sans paiement comme non réglée", () => {
    const totals = registerTotals([{ totalCents: 2500, payments: [] }]);
    assert.equal(totals.unpaidOrders, 1);
    assert.equal(totals.remainingCents, 2500);
  });

  it("signale un dépassement sans additionner de reste négatif", () => {
    const totals = registerTotals([{ totalCents: 1000, payments: [cashPayment(1500)] }]);
    assert.equal(totals.anomalies, 1);
    assert.equal(totals.remainingCents, 0);
    assert.equal(totals.coveredCents, 1500);
  });

  it("retourne des zéros pour un registre vide", () => {
    assert.deepEqual(registerTotals([]), {
      orderCount: 0,
      totalCents: 0,
      coveredCents: 0,
      pendingCents: 0,
      remainingCents: 0,
      settledOrders: 0,
      partialOrders: 0,
      unpaidOrders: 0,
      anomalies: 0,
    });
  });

  it("refuse un montant non entier", () => {
    assert.throws(() => registerTotals([{ totalCents: 1000.5, payments: [] }]));
  });
});
