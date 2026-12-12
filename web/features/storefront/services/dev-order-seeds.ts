/**
 * ADAPTATEUR DE DÉVELOPPEMENT : une commande d'exemple pour rendre la file,
 * le ticket et le suivi vérifiables. Aucune donnée client réelle.
 */
import { buildCartLine } from "./cart-rules";
import { buildPublicCatalog } from "./catalog-rules";
import { jardinCategories, jardinItems } from "./demo-catalog-jardin-dor";
import { buildOrder } from "./order-rules";
import type { PublicOrder } from "../types/order.types";

const catalog = buildPublicCatalog(
  { categories: jardinCategories, items: jardinItems },
  { showUnavailable: false },
);
const first = catalog.categories.flatMap((category) => category.items)[0];
const second = catalog.categories.flatMap((category) => category.items)[1];

export const devOrderSeedTenantId = "33333333-3333-4333-8333-333333333333";

export const devOrderSeeds: readonly PublicOrder[] =
  first && second
    ? [
        buildOrder({
          tenantSlug: "jardin-dor",
          lines: [
            buildCartLine({
              id: "LIGNE-DEMO-1",
              item: first,
              selections: [],
              quantity: 2,
              instruction: "Sans piment",
            }),
            buildCartLine({
              id: "LIGNE-DEMO-2",
              item: second,
              selections: [],
              quantity: 1,
            }),
          ],
          checkout: {
            customerName: "Client de démonstration",
            customerPhone: "+229 01 00 00 00",
            channel: "A_EMPORTER",
            tableLabel: "",
            deliveryAddress: "",
            note: "Commande d'exemple pour la file de préparation.",
          },
          trackingToken: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
          idempotencyKey: "commande-demo-0001",
          createdAt: "2026-12-12T08:30:00.000Z",
        }),
      ]
    : [];
