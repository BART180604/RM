import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createDelivery,
  groupDeliveriesBySlot,
  transitionDelivery,
} from "../features/deliveries/services/delivery-rules";

function makeDelivery(id: string, slotLabel = "11h30 – 12h30") {
  return createDelivery({
    id,
    orderId: `CMD-${id}`,
    orderLabel: `CMD-${id}`,
    customerLabel: "Service port",
    phone: "01 23 45 67 89",
    address: "Port de Cotonou",
    landmark: "Portail principal",
    destinationType: "bureau",
    slotLabel,
    paymentOnDeliveryCents: 2500,
    currency: "XOF",
    createdAt: "2026-11-30T10:00:00.000Z",
  });
}

describe("livraisons", () => {
  it("respecte la suite des statuts et historise chaque transition", () => {
    const created = makeDelivery("LIV-TEST");
    const enRoute = transitionDelivery(created, "EN_ROUTE", {
      actor: "Livreur pilote",
      note: "Prise en charge",
      at: "2026-11-30T11:00:00.000Z",
    });
    const delivered = transitionDelivery(enRoute, "LIVREE", {
      actor: "Livreur pilote",
      note: "Remise en main propre",
      at: "2026-11-30T11:50:00.000Z",
    });
    assert.equal(delivered.status, "LIVREE");
    assert.equal(delivered.assignedTo, "Livreur pilote");
    assert.equal(delivered.timeline.length, 3);
  });

  it("refuse une transition invalide sans supprimer l'historique", () => {
    const created = makeDelivery("LIV-INVALID");
    assert.throws(
      () =>
        transitionDelivery(created, "LIVREE", {
          actor: "Livreur pilote",
          note: "",
          at: "2026-11-30T11:00:00.000Z",
        }),
      /Transition refusée/,
    );
    assert.equal(created.status, "A_AFFECTER");
    assert.equal(created.timeline.length, 1);
  });

  it("regroupe les livraisons par créneau", () => {
    const groups = groupDeliveriesBySlot([
      makeDelivery("LIV-A", "12h30 – 13h30"),
      makeDelivery("LIV-B", "11h30 – 12h30"),
      makeDelivery("LIV-C", "11h30 – 12h30"),
    ]);
    assert.deepEqual(
      groups.map((group) => [group.slot, group.deliveries.length]),
      [
        ["11h30 – 12h30", 2],
        ["12h30 – 13h30", 1],
      ],
    );
  });

  it("refuse un montant à la livraison non entier", () => {
    assert.throws(
      () =>
        createDelivery({
          id: "LIV-BAD",
          orderId: "CMD-BAD",
          orderLabel: "CMD-BAD",
          customerLabel: "Service port",
          phone: "01 23 45 67 89",
          address: "Port de Cotonou",
          landmark: "",
          destinationType: "bureau",
          slotLabel: "11h30 – 12h30",
          paymentOnDeliveryCents: 12.5,
          currency: "XOF",
          createdAt: "2026-11-30T10:00:00.000Z",
        }),
      /unités entières/,
    );
  });
});
