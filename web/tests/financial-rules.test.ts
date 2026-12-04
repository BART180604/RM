import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildFinancialMovements,
  financeDay,
  financialMovementsToCsv,
  financialSummary,
  movementsBetween,
} from "../features/analytics/services/financial-rules";
import type { Payment, PaymentCorrection } from "../features/payments/types/payments.types";
import type { Expense } from "../features/expenses/types/expenses.types";
import type { CashSession } from "../features/cash/types/cash.types";

function payment(overrides: Partial<Payment> = {}): Payment {
  return {
    id: "PAY-1",
    orderId: "CMD-1",
    orderLabel: "Comptoir",
    idempotencyKey: "key-1",
    method: "especes",
    amountCents: 3000,
    currency: "XOF",
    status: "CONFIRME_CAISSE",
    reference: "",
    provider: null,
    createdAt: "2026-12-04T10:00:00.000Z",
    confirmedAt: "2026-12-04T10:00:00.000Z",
    history: [],
    ...overrides,
  };
}

function expense(overrides: Partial<Expense> = {}): Expense {
  return {
    id: "DEP-1",
    label: "Achat de riz",
    category: "ACHATS",
    amountCents: 1500,
    currency: "XOF",
    spentAt: "2026-12-04T12:00:00.000+01:00",
    supplier: "Marché",
    method: "especes",
    note: "",
    status: "ENREGISTREE",
    createdAt: "2026-12-04T11:00:00.000Z",
    cancelledAt: null,
    cancelReason: null,
    origin: "local",
    history: [],
    ...overrides,
  };
}

function correction(overrides: Partial<PaymentCorrection> = {}): PaymentCorrection {
  return {
    id: "COR-1",
    paymentId: "PAY-1",
    kind: "ANNULATION",
    amountCents: 1000,
    currency: "XOF",
    reason: "Double saisie",
    author: "Caissière",
    createdAt: "2026-12-04T11:00:00.000Z",
    ...overrides,
  };
}

function cashSession(overrides: Partial<CashSession> = {}): CashSession {
  return {
    id: "CASSE-1",
    openedAt: "2026-12-04T08:00:00.000Z",
    openedBy: "Caissière",
    openingAmountCents: 10000,
    currency: "XOF",
    status: "CLOTUREE",
    movements: [],
    closedAt: "2026-12-04T20:00:00.000Z",
    countedAmountCents: 9500,
    theoreticalAmountCents: 10000,
    differenceCents: -500,
    justification: "Rendu de monnaie non retrouvé",
    ...overrides,
  };
}

describe("registre financier", () => {
  it("classe chaque mouvement et ignore un écart de caisse nul ou non clôturé", () => {
    const movements = buildFinancialMovements({
      payments: [payment(), payment({ id: "PAY-2", status: "EN_ATTENTE", amountCents: 2000 })],
      corrections: [correction()],
      expenses: [
        expense(),
        expense({ id: "DEP-2", status: "ANNULEE", amountCents: 7000 }),
      ],
      cashSessions: [
        cashSession(),
        cashSession({ id: "CASSE-2", differenceCents: 0 }),
        cashSession({ id: "CASSE-3", status: "OUVERTE", differenceCents: null }),
      ],
    });

    assert.equal(movements.length, 6);
    const pending = movements.find((movement) => movement.sourceId === "PAY-2");
    assert.equal(pending?.direction, "NEUTRE");
    assert.equal(pending?.status, "EN_ATTENTE");

    const cancelled = movements.find((movement) => movement.sourceId === "DEP-2");
    assert.equal(cancelled?.direction, "NEUTRE");
    assert.equal(cancelled?.status, "ANNULE");

    const missing = movements.find((movement) => movement.kind === "ECART_CAISSE");
    assert.equal(missing?.direction, "SORTIE");
    assert.equal(missing?.amountCents, 500);

    const sorted = [...movements].sort((left, right) => right.at.localeCompare(left.at));
    assert.deepEqual(
      movements.map((movement) => movement.id),
      sorted.map((movement) => movement.id),
    );
  });

  it("calcule un solde sans faire compter les lignes annulées", () => {
    const summary = financialSummary({
      payments: [
        payment(),
        payment({ id: "PAY-2", method: "mobile-money", amountCents: 2000, status: "EN_ATTENTE" }),
      ],
      corrections: [correction()],
      expenses: [
        expense(),
        expense({ id: "DEP-2", status: "ANNULEE", amountCents: 7000 }),
      ],
      cashSessions: [cashSession()],
    });

    assert.equal(summary.confirmedIncomeCents, 3000);
    assert.equal(summary.pendingCents, 2000);
    assert.equal(summary.expenseCents, 1500);
    assert.equal(summary.cancelledExpenseCents, 7000);
    assert.equal(summary.correctionCents, 1000);
    assert.equal(summary.cashDifferenceCents, -500);
    assert.equal(summary.netCents, 0);

    const cash = summary.byMethod.find((method) => method.method === "especes");
    assert.equal(cash?.confirmedCents, 3000);
  });

  it("filtre les mouvements selon le jour local de Porto-Novo", () => {
    const movements = buildFinancialMovements({
      payments: [
        payment({ id: "PAY-LATE", createdAt: "2026-12-03T23:30:00.000Z", confirmedAt: null }),
      ],
      corrections: [],
      expenses: [],
      cashSessions: [],
    });
    assert.equal(financeDay("2026-12-03T23:30:00.000Z"), "2026-12-04");
    assert.equal(movementsBetween(movements, "2026-12-04", "2026-12-04").length, 1);
    assert.equal(movementsBetween(movements, "2026-12-03", "2026-12-03").length, 0);
  });

  it("produit un CSV lisible, échappé et sans décimale", () => {
    const movements = buildFinancialMovements({
      payments: [],
      corrections: [],
      expenses: [expense({ label: "Riz; sac de 25 kg", note: 'Dit "urgent"' })],
      cashSessions: [],
    });
    const csv = financialMovementsToCsv(movements);
    const [header, row] = csv.split("\r\n");
    assert.match(header, /Montant FCFA/);
    assert.match(row, /"Riz; sac de 25 kg"/);
    assert.match(row, /1500/);
    assert.doesNotMatch(row, /1500[.,]00/);
  });
});
