import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  demoMenuCategories,
  demoMenuItems,
} from "../features/catalog/services/demo-menu";
import { buildPublicCatalog } from "../features/storefront/services/catalog-rules";
import {
  addLine,
  buildCartLine,
  cartTotals,
  changeQuantity,
  removeLine,
  resolveSelections,
} from "../features/storefront/services/cart-rules";
import {
  buildOrder,
  createTrackingToken,
  maskPhone,
  nextOrderStatuses,
  parseSubmittedLines,
  rebuildLines,
  isTrackingExpired,
  trackingTokenPattern,
  transitionOrder,
  validateCheckout,
} from "../features/storefront/services/order-rules";
import { createDevOrderRepository } from "../features/storefront/services/order-repository.dev";
import type { CheckoutInput } from "../features/storefront/types/order.types";

const catalog = buildPublicCatalog(
  { categories: demoMenuCategories, items: demoMenuItems },
  { showUnavailable: true },
);
const allItems = catalog.categories.flatMap((category) => category.items);
const simpleItem = allItems.find((item) => item.available && item.optionGroups.length === 0) ?? allItems[0];
const optionItem = allItems.find((item) => item.optionGroups.length > 0);
const token = "123e4567-e89b-42d3-a456-426614174000";
const createdAt = "2026-12-10T12:00:00.000Z";

const checkout: CheckoutInput = {
  customerName: "Awa Houngbo",
  customerPhone: "+229 01 02 03 04",
  channel: "A_EMPORTER",
  tableLabel: "",
  deliveryAddress: "",
  note: "",
};

function lineFor(item = simpleItem) {
  return buildCartLine({
    id: "LIGNE-1",
    item,
    selections: [],
    quantity: 2,
  });
}

describe("panier du storefront", () => {
  it("refuse un choix inconnu ou un minimum non respecté", () => {
    assert.ok(optionItem);
    const group = optionItem.optionGroups[0];
    const unknown = resolveSelections(optionItem, ["choix-inconnu"]);
    assert.equal(unknown.errors.some((error) => error.includes("ne fait pas partie")), true);

    if (group.minSelections > 0) {
      const missing = resolveSelections(optionItem, []);
      assert.equal(missing.errors.length > 0, true);
    }

    const valid = resolveSelections(optionItem, [group.choices[0].id]);
    if (group.minSelections <= 1) {
      assert.deepEqual(valid.errors, []);
      assert.equal(valid.selections[0].choiceId, group.choices[0].id);
    }
  });

  it("calcule le total de ligne à partir du catalogue, en entiers", () => {
    const line = lineFor();
    assert.equal(line.lineTotal.minorAmount, simpleItem.price.minorAmount * 2);
    assert.equal(line.lineTotal.currency, "XOF");
    assert.equal(Number.isSafeInteger(line.lineTotal.minorAmount), true);
    assert.throws(() =>
      buildCartLine({ id: "X", item: simpleItem, selections: [], quantity: 0 }),
    );
    assert.throws(() =>
      buildCartLine({ id: "X", item: simpleItem, selections: [], quantity: 21 }),
    );
  });

  it("additionne, change la quantité et retire une ligne", () => {
    const first = lineFor();
    const second = { ...lineFor(), id: "LIGNE-2" };
    const lines = addLine(addLine([], first), second);
    assert.equal(cartTotals(lines).minorAmount, first.lineTotal.minorAmount * 2);

    const changed = changeQuantity(lines, "LIGNE-1", 3);
    assert.equal(changed[0].quantity, 3);
    assert.equal(changed[0].lineTotal.minorAmount, first.unitWithOptions.minorAmount * 3);
    assert.equal(removeLine(changed, "LIGNE-1").length, 1);
    assert.equal(changeQuantity(lines, "LIGNE-2", 0).length, 1);
  });

  it("refuse de mélanger deux devises", () => {
    const eur = { ...lineFor(), lineTotal: { minorAmount: 1000, currency: "EUR" as const } };
    assert.throws(() => addLine([eur], lineFor()));
  });
});

describe("commande du storefront", () => {
  it("valide les coordonnées sans accepter de champ vide", () => {
    assert.deepEqual(validateCheckout(checkout), {});
    assert.equal(validateCheckout({ ...checkout, customerName: " " }).customerName !== undefined, true);
    assert.equal(validateCheckout({ ...checkout, customerPhone: "abc" }).customerPhone !== undefined, true);
    assert.equal(validateCheckout({ ...checkout, channel: "SUR_PLACE" }).tableLabel !== undefined, true);
    assert.equal(
      validateCheckout({ ...checkout, channel: "LIVRAISON" }).deliveryAddress !== undefined,
      true,
    );
    assert.deepEqual(validateCheckout({ ...checkout, channel: "LIVRAISON", deliveryAddress: "Rue 12, Cotonou" }), {});
  });

  it("génère un jeton de suivi aléatoire, jamais un identifiant de commande", () => {
    assert.equal(trackingTokenPattern.test(createTrackingToken()), true);
    assert.equal(trackingTokenPattern.test("CMD-2026-001"), false);
    assert.throws(() => createTrackingToken(() => "CMD-1"));
  });

  it("reconstruit les lignes côté serveur avec les prix du catalogue", () => {
    const lines = rebuildLines(
      [{ itemId: simpleItem.id, quantity: 1, choiceIds: [], instruction: "Sans piment" }],
      catalog,
      () => "LIGNE-SERVEUR",
    );
    assert.equal(lines[0].id, "LIGNE-SERVEUR");
    assert.equal(lines[0].lineTotal.minorAmount, simpleItem.price.minorAmount);
    assert.equal(lines[0].instruction, "Sans piment");

    assert.throws(() =>
      rebuildLines([{ itemId: "plat-inconnu", quantity: 1, choiceIds: [], instruction: "" }], catalog, () => "X"),
    );
    assert.throws(() => rebuildLines([], catalog, () => "X"));
  });

  it("ignore les lignes soumises mal formées", () => {
    assert.deepEqual(parseSubmittedLines("pas du json"), []);
    assert.deepEqual(parseSubmittedLines(null), []);
    assert.deepEqual(
      parseSubmittedLines(
        JSON.stringify([
          { itemId: simpleItem.id, quantity: 1, choiceIds: [], instruction: "" },
          { itemId: 42, quantity: 1 },
          { itemId: simpleItem.id, quantity: 1.5, choiceIds: [] },
        ]),
      ).length,
      1,
    );
  });

  it("construit une commande publique minimale avec sa référence", () => {
    const order = buildOrder({
      tenantSlug: "rive-dore",
      lines: [lineFor()],
      checkout,
      trackingToken: token,
      idempotencyKey: "commande-test-0001",
      createdAt,
    });
    assert.match(order.reference, /^CMD-20261210-[0-9A-F]{6}$/);
    assert.equal(order.status, "RECUE");
    assert.equal(order.customerName, "Awa Houngbo");
    assert.equal(order.total.minorAmount, lineFor().lineTotal.minorAmount);
    assert.equal(order.history.length, 1);
  });

  it("masque le téléphone dans un lien partagé", () => {
    assert.equal(maskPhone("+229 01 02 03 04"), "•••••••0304");
    assert.equal(maskPhone("12"), "••••");
  });

  it("isole les commandes par restaurant et par jeton", async () => {
    const repository = createDevOrderRepository();
    const order = buildOrder({
      tenantSlug: "rive-dore",
      lines: [lineFor()],
      checkout,
      trackingToken: token,
      idempotencyKey: "commande-test-0001",
      createdAt,
    });
    await repository.create("11111111-1111-4111-8111-111111111111", order);
    assert.equal(
      (await repository.findByTrackingToken("11111111-1111-4111-8111-111111111111", token))?.reference,
      order.reference,
    );
    assert.equal(await repository.findByTrackingToken("22222222-2222-4222-8222-222222222222", token), null);
    assert.equal(await repository.findByTrackingToken("11111111-1111-4111-8111-111111111111", "autre-jeton"), null);
  });
});

describe("cycle de vie de la commande", () => {
  function existingOrder() {
    return buildOrder({
      tenantSlug: "rive-dore",
      lines: [lineFor()],
      checkout,
      trackingToken: token,
      idempotencyKey: "commande-test-0001",
      createdAt,
    });
  }

  it("avance dans l'ordre et horodate chaque étape", () => {
    const preparing = transitionOrder(existingOrder(), "EN_PREPARATION", {
      actor: "Propriétaire",
      now: "2026-12-10T12:10:00.000Z",
    });
    assert.equal(preparing.status, "EN_PREPARATION");
    assert.equal(preparing.history.length, 2);
    assert.match(preparing.history[1].label, /Propriétaire/);
    assert.equal(preparing.history[1].at, "2026-12-10T12:10:00.000Z");

    const ready = transitionOrder(preparing, "PRETE", { actor: "Cuisine" });
    assert.equal(ready.status, "PRETE");
  });

  it("refuse un saut d'état et toute réécriture d'un état terminal", () => {
    assert.throws(() => transitionOrder(existingOrder(), "SERVIE", { actor: "Propriétaire" }));
    const served = ["EN_PREPARATION", "PRETE", "SERVIE"].reduce(
      (order, status) => transitionOrder(order, status as never, { actor: "Propriétaire" }),
      existingOrder(),
    );
    assert.deepEqual(nextOrderStatuses(served.status), []);
    assert.throws(() =>
      transitionOrder(served, "ANNULEE", { actor: "Propriétaire", reason: "erreur" }),
    );
  });

  it("exige un motif pour annuler", () => {
    assert.throws(() => transitionOrder(existingOrder(), "ANNULEE", { actor: "Propriétaire" }));
    const cancelled = transitionOrder(existingOrder(), "ANNULEE", {
      actor: "Propriétaire",
      reason: "Client injoignable",
    });
    assert.equal(cancelled.status, "ANNULEE");
    assert.match(cancelled.history[1].label, /Client injoignable/);
  });

  it("met à jour la commande dans son tenant, invisible ailleurs", async () => {
    const repository = createDevOrderRepository();
    const order = existingOrder();
    await repository.create("11111111-1111-4111-8111-111111111111", order);

    const updated = await repository.updateStatus(
      "11111111-1111-4111-8111-111111111111",
      order.reference,
      "EN_PREPARATION",
      { actor: "Propriétaire" },
    );
    assert.equal(updated.status, "EN_PREPARATION");
    assert.equal((await repository.list("11111111-1111-4111-8111-111111111111"))[0].status, "EN_PREPARATION");

    await assert.rejects(() =>
      repository.updateStatus("22222222-2222-4222-8222-222222222222", order.reference, "EN_PREPARATION", {
        actor: "Propriétaire",
      }),
    );
  });
});

describe("sécurité et durabilité de la commande", () => {
  it("dedouble une répétition de requête par clé d'idempotence", async () => {
    const repository = createDevOrderRepository();
    const order = buildOrder({
      tenantSlug: "rive-dore",
      lines: [lineFor()],
      checkout,
      trackingToken: token,
      idempotencyKey: "commande-test-0001",
      createdAt,
    });
    const first = await repository.create("11111111-1111-4111-8111-111111111111", order);
    const second = await repository.create("11111111-1111-4111-8111-111111111111", {
      ...order,
      trackingToken: "223e4567-e89b-42d3-a456-426614174000",
    });
    assert.equal(first.trackingToken, second.trackingToken);
    assert.equal((await repository.list("11111111-1111-4111-8111-111111111111")).length, 1);
  });

  it("expire le lien de suivi au bout de la durée prévue", () => {
    const order = buildOrder({
      tenantSlug: "rive-dore",
      lines: [lineFor()],
      checkout,
      trackingToken: token,
      idempotencyKey: "commande-test-0001",
      createdAt,
    });
    assert.equal(
      new Date(order.trackingExpiresAt).getTime() - new Date(order.createdAt).getTime(),
      30 * 86_400_000,
    );
    assert.equal(isTrackingExpired(order, new Date("2026-12-20T00:00:00.000Z")), false);
    assert.equal(isTrackingExpired(order, new Date("2027-02-01T00:00:00.000Z")), true);
  });

  it("exige une clé d'idempotence à la création", () => {
    assert.throws(() =>
      buildOrder({
        tenantSlug: "rive-dore",
        lines: [lineFor()],
        checkout,
        trackingToken: token,
        idempotencyKey: "court",
        createdAt,
      }),
    );
  });
});
