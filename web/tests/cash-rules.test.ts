import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  addCashMovement,
  calculateTheoreticalCents,
  closeCashSession,
  createCashSession,
  formatCashDifference,
} from "../features/cash/services/cash-rules";

const openedAt = "2026-11-30T08:00:00.000Z";

function openSession() {
  return createCashSession({
    id: "CASSE-TEST",
    openedAt,
    openedBy: "Caissière pilote",
    openingAmountCents: 10000,
    currency: "XOF",
  });
}

describe("caisse", () => {
  it("calcule le solde théorique avec les mouvements et encaissements", () => {
    let session = openSession();
    session = addCashMovement(session, {
      id: "movement-1",
      label: "Fond complémentaire",
      kind: "ENTREE",
      amountCents: 2000,
      createdAt: "2026-11-30T09:00:00.000Z",
    });
    assert.equal(calculateTheoreticalCents(session, 5000), 17000);
  });

  it("exige une justification quand il y a un écart", () => {
    const session = openSession();
    assert.throws(
      () =>
        closeCashSession({
          session,
          cashPaymentsCents: 5000,
          countedAmountCents: 14900,
          justification: "",
          closedAt: "2026-11-30T18:00:00.000Z",
        }),
      /justification/,
    );
  });

  it("conserve l'historique lors de la clôture", () => {
    const session = openSession();
    const closed = closeCashSession({
      session,
      cashPaymentsCents: 5000,
      countedAmountCents: 15000,
      justification: "Écart lié à un billet froissé non retenu",
      closedAt: "2026-11-30T18:00:00.000Z",
    });
    assert.equal(closed.status, "CLOTUREE");
    assert.equal(closed.differenceCents, 0);
    assert.equal(closed.openingAmountCents, 10000);
    assert.equal(closed.justification, "Écart lié à un billet froissé non retenu");
    assert.equal(formatCashDifference(-100, "XOF"), "Écart −100 F");
  });

  it("refuse un montant de caisse non entier", () => {
    assert.throws(
      () =>
        createCashSession({
          id: "CASSE-BAD",
          openedAt,
          openedBy: "Caissière pilote",
          openingAmountCents: 100.5,
          currency: "XOF",
        }),
      /unités entières/,
    );
  });
});
