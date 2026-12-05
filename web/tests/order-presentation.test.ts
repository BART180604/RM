import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { demoOrders } from "../features/orders/services/demo-orders";
import {
  filterOrders,
  getOrderCoverPhotos,
  getOrderGalleryPhotos,
} from "../features/orders/services/order-presentation";
import type { OrderDraft } from "../features/orders/types/order-draft";

describe("présentation des commandes", () => {
  it("utilise les photos réellement liées aux lignes, sans dépasser les vignettes prévues", () => {
    const order = demoOrders.find((entry) => entry.id === "CMD-DEMO-1041");
    assert.ok(order);

    const photos = getOrderGalleryPhotos(order.lines);
    assert.equal(photos.length, 3);
    assert.deepEqual(
      photos.map((photo) => photo.imagePath),
      [
        "/images/chicken-braise-demo-plate.jpg",
        "/images/chicken-braise-demo-leg.jpg",
        "/images/chicken-braise-demo-rice.jpg",
      ],
    );
    assert.equal(getOrderCoverPhotos(order.lines).length, 1);
  });

  it("ne simule pas de photos lorsque la ligne n’a pas de photo associée", () => {
    const order = demoOrders[0];
    assert.ok(order);
    const orderWithoutImage: OrderDraft = {
      ...order,
      lines: [
        {
          ...order.lines[0]!,
          itemId: "plat-inconnu",
          imagePathsSnapshot: [],
        },
      ],
    };

    assert.deepEqual(getOrderCoverPhotos(orderWithoutImage.lines)[0]?.imagePath, "");
  });

  it("filtre par canal, état de préparation, recherche et période", () => {
    const now = new Date("2026-11-29T12:00:00.000Z");
    const filters = {
      search: "port de cotonou",
      channel: "livraison" as const,
      preparation: "PRETE" as const,
      period: "today" as const,
      now,
    };

    assert.deepEqual(filterOrders(demoOrders, filters).map((order) => order.id), ["CMD-DEMO-1041"]);
    assert.deepEqual(
      filterOrders(demoOrders, { ...filters, period: "7-days" }).map((order) => order.id),
      ["CMD-DEMO-1041"],
    );
    assert.deepEqual(
      filterOrders(demoOrders, { ...filters, preparation: "EN_PREPARATION" }).map((order) => order.id),
      [],
    );
  });

  it("traite explicitement une date invalide comme hors de la période", () => {
    const order = demoOrders[0];
    assert.ok(order);
    const invalidOrder = { ...order, createdAt: "date invalide" };

    assert.deepEqual(
      filterOrders([invalidOrder], {
        search: "",
        channel: "all",
        preparation: "all",
        period: "7-days",
        now: new Date("2026-11-29T12:00:00.000Z"),
      }),
      [],
    );
  });
});
