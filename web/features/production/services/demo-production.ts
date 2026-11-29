import { demoOrders } from "../../orders/services/demo-orders";
import type { OptionSelection } from "../../orders/types/order-draft";
import type {
  LeftoverDeclarationView,
  ProductionBatchView,
  ProductionLinkView,
  ProductionPlanView,
  ProductionServiceLabel,
} from "../types/production.types";
import { calculateSuggestedQuantity } from "./production-rules";

const serviceDate = "2026-11-29";
const serviceLabel: ProductionServiceLabel = "Déjeuner";

function orderLine(orderId: string, itemId: string) {
  return demoOrders.find((order) => order.id === orderId)?.lines.find((line) => line.itemId === itemId);
}

function snapshotOptions(line: ReturnType<typeof orderLine>): OptionSelection[] {
  return line ? line.options.map((option) => ({ ...option })) : [];
}

function suggested(productId: string): number {
  return calculateSuggestedQuantity(demoOrders, productId, serviceDate, serviceLabel);
}

export const demoProductionPlans: ProductionPlanView[] = [
  {
    id: "PROD-DEMO-201",
    productId: "plat-riz-poulet",
    productName: "Riz au poulet",
    serviceDate,
    serviceLabel,
    suggestedQuantity: suggested("plat-riz-poulet"),
    targetQuantity: 8,
    capacityLimit: null,
    confirmedAt: "2026-11-29T09:30:00.000Z",
  },
  {
    id: "PROD-DEMO-202",
    productId: "plat-poulet-braise",
    productName: "Poulet braisé",
    serviceDate,
    serviceLabel,
    suggestedQuantity: suggested("plat-poulet-braise"),
    targetQuantity: 5,
    capacityLimit: null,
    confirmedAt: "2026-11-29T09:32:00.000Z",
  },
  {
    id: "PROD-DEMO-203",
    productId: "plat-attiekie-poisson",
    productName: "Attiéké au poisson",
    serviceDate,
    serviceLabel,
    suggestedQuantity: suggested("plat-attiekie-poisson"),
    targetQuantity: 1,
    capacityLimit: null,
    confirmedAt: null,
  },
  {
    id: "PROD-DEMO-204",
    productId: "plat-salade",
    productName: "Salade du jour",
    serviceDate,
    serviceLabel,
    suggestedQuantity: suggested("plat-salade"),
    targetQuantity: 6,
    capacityLimit: null,
    confirmedAt: "2026-11-29T09:35:00.000Z",
  },
];

export const demoProductionBatches: ProductionBatchView[] = [
  {
    id: "LOT-DEMO-301",
    planId: "PROD-DEMO-201",
    productId: "plat-riz-poulet",
    lotCode: "RIZ-29A",
    producedQuantity: 8,
    preparedAt: "2026-11-29T09:50:00.000Z",
    bestBeforeAt: "2026-11-29T16:00:00.000Z",
  },
  {
    id: "LOT-DEMO-302",
    planId: "PROD-DEMO-202",
    productId: "plat-poulet-braise",
    lotCode: "BRAISE-29A",
    producedQuantity: 5,
    preparedAt: "2026-11-29T09:55:00.000Z",
    bestBeforeAt: "2026-11-29T17:00:00.000Z",
  },
  {
    id: "LOT-DEMO-303",
    planId: "PROD-DEMO-204",
    productId: "plat-salade",
    lotCode: "SALADE-29A",
    producedQuantity: 6,
    preparedAt: "2026-11-29T10:05:00.000Z",
    bestBeforeAt: "2026-11-29T14:30:00.000Z",
  },
];

export const demoProductionLinks: ProductionLinkView[] = [
  {
    id: "AFF-DEMO-401",
    batchId: "LOT-DEMO-301",
    orderId: "CMD-DEMO-1042",
    orderItemId: "CMD-DEMO-1042-1",
    customerLabel: "Comptoir Plateau",
    reservedQuantity: 2,
    soldQuantity: 0,
    options: snapshotOptions(orderLine("CMD-DEMO-1042", "plat-riz-poulet")),
    instruction: "Sauce à part pour le deuxième plat.",
  },
  {
    id: "AFF-DEMO-402",
    batchId: "LOT-DEMO-302",
    orderId: "CMD-DEMO-1041",
    orderItemId: "CMD-DEMO-1041-1",
    customerLabel: "Livraison Port de Cotonou",
    reservedQuantity: 3,
    soldQuantity: 0,
    options: snapshotOptions(orderLine("CMD-DEMO-1041", "plat-poulet-braise")),
    instruction: "Bien emballer les sauces séparément.",
  },
];

export const demoDeclarations: LeftoverDeclarationView[] = [
  {
    id: "DEC-DEMO-501",
    batchId: "LOT-DEMO-303",
    quantity: 2,
    disposition: "SUIVI_INVENDU",
    reason: "OVERPRODUCTION",
    declaredAt: "2026-11-29T10:20:00.000Z",
    local: false,
  },
  {
    id: "DEC-DEMO-502",
    batchId: "LOT-DEMO-303",
    quantity: 1,
    disposition: "PERTE",
    reason: "SPOILAGE",
    declaredAt: "2026-11-29T10:25:00.000Z",
    local: false,
  },
];

export function findDemoProductionPlan(id: string): ProductionPlanView | undefined {
  return demoProductionPlans.find((plan) => plan.id === id);
}
