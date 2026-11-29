import type { OrderDraft } from "../../orders/types/order-draft";
import type {
  LeftoverDeclarationView,
  LeftoverDisposition,
  PreparationRow,
  ProductionBatchView,
  ProductionLinkView,
  ProductionPlanDraft,
  ProductionPlanView,
  ProductionRecord,
  ProductionServiceLabel,
  ProductionSummary,
  WasteReason,
} from "../types/production.types";

const timeZone = "Africa/Porto-Novo";
const reasons: WasteReason[] = [
  "OVERPRODUCTION",
  "SPOILAGE",
  "PREPARATION_ERROR",
  "CUSTOMER_RETURN",
  "OTHER",
];

function nonNegative(value: number): number {
  return Math.max(0, value);
}

function requirePositiveInteger(value: number, label: string): void {
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${label} doit être un nombre entier positif.`);
  }
}

export function serviceDateFromTimestamp(iso: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(iso));
  const year = parts.find((part) => part.type === "year")?.value ?? "";
  const month = parts.find((part) => part.type === "month")?.value ?? "";
  const day = parts.find((part) => part.type === "day")?.value ?? "";
  return `${year}-${month}-${day}`;
}

export function serviceLabelFromTimestamp(iso: string): ProductionServiceLabel {
  const parts = new Intl.DateTimeFormat("fr-FR", {
    timeZone,
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));
  const hour = Number(parts.find((part) => part.type === "hour")?.value ?? "");
  return hour < 15 ? "Déjeuner" : "Dîner";
}

export function isCountableOrder(order: OrderDraft): boolean {
  return order.statuses.orderState === "CONFIRME";
}

export function suggestionSourcesForPlan(
  orders: OrderDraft[],
  productId: string,
  serviceDate: string,
  serviceLabel: ProductionServiceLabel,
): { quantity: number; orderIds: string[] } {
  let quantity = 0;
  const orderIds: string[] = [];

  for (const order of orders) {
    if (!isCountableOrder(order)) {
      continue;
    }
    if (serviceDateFromTimestamp(order.createdAt) !== serviceDate) {
      continue;
    }
    if (serviceLabelFromTimestamp(order.createdAt) !== serviceLabel) {
      continue;
    }
    const ordered = order.lines
      .filter((line) => line.itemId === productId)
      .reduce((total, line) => total + line.quantity, 0);
    if (ordered > 0) {
      quantity += ordered;
      orderIds.push(order.id);
    }
  }

  return { quantity, orderIds };
}

export function calculateSuggestedQuantity(
  orders: OrderDraft[],
  productId: string,
  serviceDate: string,
  serviceLabel: ProductionServiceLabel,
): number {
  return suggestionSourcesForPlan(orders, productId, serviceDate, serviceLabel).quantity;
}

export function createAnticipatedPlan({
  id,
  idempotencyKey,
  productId,
  productName,
  serviceDate,
  serviceLabel,
  targetQuantity,
  createdAt,
}: {
  id: string;
  idempotencyKey: string;
  productId: string;
  productName: string;
  serviceDate: string;
  serviceLabel: ProductionServiceLabel;
  targetQuantity: number;
  createdAt: string;
}): ProductionPlanDraft {
  requirePositiveInteger(targetQuantity, "La quantité prévue");
  if (productName.trim().length === 0) {
    throw new Error("Indiquez un produit.");
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(serviceDate)) {
    throw new Error("La date de service doit être une date complète.");
  }

  return {
    id,
    idempotencyKey,
    productId,
    productName: productName.trim(),
    serviceDate,
    serviceLabel,
    suggestedQuantity: 0,
    targetQuantity,
    capacityLimit: null,
    confirmedAt: createdAt,
    local: true,
    createdAt,
  };
}

export function calculateProductionSummary({
  plan,
  batches,
  links,
  declarations,
}: {
  plan: ProductionPlanView;
  batches: ProductionBatchView[];
  links: ProductionLinkView[];
  declarations: LeftoverDeclarationView[];
}): ProductionSummary {
  const planBatches = batches.filter((batch) => batch.planId === plan.id);
  const batchIds = new Set(planBatches.map((batch) => batch.id));
  const planLinks = links.filter((link) => batchIds.has(link.batchId));
  const planDeclarations = declarations.filter((declaration) => batchIds.has(declaration.batchId));

  const preparedQuantity = planBatches.reduce((total, batch) => total + batch.producedQuantity, 0);
  const reservedQuantity = planLinks.reduce((total, link) => total + link.reservedQuantity, 0);
  const soldQuantity = planLinks.reduce((total, link) => total + link.soldQuantity, 0);
  const unsoldQuantity = planDeclarations
    .filter((declaration) => declaration.disposition === "SUIVI_INVENDU")
    .reduce((total, declaration) => total + declaration.quantity, 0);
  const lostQuantity = planDeclarations
    .filter((declaration) => declaration.disposition === "PERTE")
    .reduce((total, declaration) => total + declaration.quantity, 0);
  const remainingQuantity = nonNegative(preparedQuantity - soldQuantity - lostQuantity);
  const reservedPendingQuantity = nonNegative(reservedQuantity - soldQuantity);

  return {
    suggestedQuantity: plan.suggestedQuantity,
    targetQuantity: plan.targetQuantity,
    preparedQuantity,
    soldQuantity,
    reservedQuantity,
    reservedPendingQuantity,
    unsoldQuantity,
    lostQuantity,
    remainingQuantity,
    toReviewQuantity: nonNegative(remainingQuantity - reservedPendingQuantity - unsoldQuantity),
    toPrepareQuantity: nonNegative(plan.targetQuantity - preparedQuantity),
    sourceOrderIds: [...new Set(planLinks.map((link) => link.orderId))],
    anticipated: plan.suggestedQuantity === 0 && plan.targetQuantity > 0,
  };
}

export function projectProductionSummary(
  base: ProductionSummary,
  quantity: number,
  declaration: { quantity: number; disposition: LeftoverDisposition } | null,
): { preparedQuantity: number; remainingQuantity: number; toReviewQuantity: number } {
  const added = Number.isInteger(quantity) && quantity > 0 ? quantity : 0;
  const declared =
    declaration && Number.isInteger(declaration.quantity) && declaration.quantity > 0
      ? declaration.quantity
      : 0;
  const lostAdded = declaration?.disposition === "PERTE" ? declared : 0;
  const unsoldAdded = declaration?.disposition === "SUIVI_INVENDU" ? declared : 0;
  const remainingQuantity = nonNegative(base.remainingQuantity + added - lostAdded);

  return {
    preparedQuantity: base.preparedQuantity + added,
    remainingQuantity,
    toReviewQuantity: nonNegative(
      remainingQuantity - base.reservedPendingQuantity - base.unsoldQuantity - unsoldAdded,
    ),
  };
}

export function buildPreparationRows(
  links: ProductionLinkView[],
  orders: OrderDraft[],
  productName: string,
): PreparationRow[] {
  return links.map((link) => {
    const order = orders.find((candidate) => candidate.id === link.orderId);
    const line = order?.lines.find((candidate) => candidate.id === link.orderItemId);
    return {
      id: link.id,
      orderId: link.orderId,
      customerLabel: order?.customerLabel ?? link.customerLabel,
      productName: line?.nameSnapshot ?? productName,
      quantity: link.reservedQuantity,
      options: (line?.options ?? link.options).map((option) => ({ ...option })),
      instruction: line?.instruction ?? link.instruction,
      preserved: Boolean(line),
    };
  });
}

export function createProductionRecord({
  id,
  idempotencyKey,
  plan,
  quantity,
  preparedAt,
  lotCode,
  bestBeforeAt,
  declaration,
  availableToReview,
  createdAt,
}: {
  id: string;
  idempotencyKey: string;
  plan: ProductionPlanView;
  quantity: number;
  preparedAt: string;
  lotCode: string;
  bestBeforeAt: string;
  declaration: {
    quantity: number;
    disposition: LeftoverDisposition;
    reason: WasteReason;
  } | null;
  availableToReview: number;
  createdAt: string;
}): ProductionRecord {
  requirePositiveInteger(quantity, "La quantité produite");
  if (Number.isNaN(new Date(preparedAt).getTime())) {
    throw new Error("Indiquez une heure de préparation valide.");
  }
  if (bestBeforeAt && Number.isNaN(new Date(bestBeforeAt).getTime())) {
    throw new Error("Indiquez une date limite de consommation valide.");
  }

  const declarations: LeftoverDeclarationView[] = [];
  if (declaration) {
    requirePositiveInteger(declaration.quantity, "La quantité à déclarer");
    if (!reasons.includes(declaration.reason)) {
      throw new Error("Motif de déclaration inconnu.");
    }
    if (declaration.disposition !== "SUIVI_INVENDU" && declaration.disposition !== "PERTE") {
      throw new Error("Choisissez « suivre comme invendu » ou « déclarer une perte ».");
    }
    if (declaration.quantity > availableToReview + quantity) {
      throw new Error("La quantité déclarée dépasse le restant disponible.");
    }
    declarations.push({
      id: `${id}-declaration`,
      batchId: id,
      quantity: declaration.quantity,
      disposition: declaration.disposition,
      reason: declaration.reason,
      declaredAt: createdAt,
      local: true,
    });
  }

  return {
    id,
    idempotencyKey,
    planId: plan.id,
    productId: plan.productId,
    productName: plan.productName,
    serviceDate: plan.serviceDate,
    serviceLabel: plan.serviceLabel,
    batch: {
      id,
      planId: plan.id,
      productId: plan.productId,
      lotCode: lotCode.trim() || null,
      producedQuantity: quantity,
      preparedAt,
      bestBeforeAt: bestBeforeAt || null,
    },
    declarations,
    createdAt,
  };
}
