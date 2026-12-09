import type { CashSession } from "../../cash/types/cash.types";
import type { Delivery } from "../../deliveries/types/deliveries.types";
import type { InventoryState } from "../../inventory/types/inventory.types";
import { readStock } from "../../inventory/services/inventory-rules";
import type { OrderDraft } from "../../orders/types/order-draft";
import type { Payment } from "../../payments/types/payments.types";
import type {
  ProductionPlanDraft,
  ProductionRecord,
} from "../../production/types/production.types";

export type DashboardActionIcon =
  | "orders"
  | "production"
  | "delivery"
  | "cash"
  | "stock"
  | "payment";

export type DashboardAction = {
  id: string;
  label: string;
  detail: string;
  badge: string;
  tone: "warning" | "sage" | "neutral" | "danger";
  href: string;
  icon: DashboardActionIcon;
  featured: boolean;
};

export type DashboardAlert = {
  id: string;
  label: string;
  detail: string;
  tone: "danger" | "warning" | "sage";
  href: string;
};

export type DashboardSnapshot = {
  orders: {
    total: number;
    drafts: number;
    confirmed: number;
    cancelled: number;
    toPrepare: number;
    toHandle: number;
  };
  production: {
    plannedQuantity: number;
    preparedQuantity: number;
    remainingQuantity: number;
    lostQuantity: number;
  };
  payments: {
    confirmedCents: number;
    pendingCents: number;
    registeredCents: number;
    failedCents: number;
  };
  deliveries: {
    total: number;
    toAssign: number;
    enRoute: number;
    delivered: number;
    incident: number;
  };
  cash: {
    openSessions: number;
    unexplainedVarianceCents: number;
  };
  stock: {
    low: number;
    out: number;
    incoherent: number;
  };
  alerts: DashboardAlert[];
  actions: DashboardAction[];
};

export type DashboardInput = {
  orders: readonly OrderDraft[];
  payments: readonly Payment[];
  productionPlans: readonly ProductionPlanDraft[];
  productionRecords: readonly ProductionRecord[];
  deliveries: readonly Delivery[];
  inventory: InventoryState;
  cashSessions: readonly CashSession[];
};

function countDeliveries(deliveries: readonly Delivery[], status: Delivery["status"]): number {
  return deliveries.filter((delivery) => delivery.status === status).length;
}

export function buildDashboardSnapshot(input: DashboardInput): DashboardSnapshot {
  const orders = {
    total: input.orders.length,
    drafts: input.orders.filter((order) => order.statuses.orderState === "BROUILLON_LOCAL").length,
    confirmed: input.orders.filter((order) => order.statuses.orderState === "CONFIRME").length,
    cancelled: input.orders.filter((order) => order.statuses.orderState === "ANNULE").length,
    toPrepare: input.orders.filter(
      (order) =>
        order.statuses.orderState !== "ANNULE" &&
        (order.statuses.preparationState === "A_PREPARER" ||
          order.statuses.preparationState === "EN_PREPARATION"),
    ).length,
    toHandle: input.orders.filter(
      (order) =>
        order.statuses.orderState !== "ANNULE" &&
        (order.statuses.orderState === "BROUILLON_LOCAL" ||
          order.statuses.preparationState === "A_PREPARER" ||
          order.statuses.preparationState === "EN_PREPARATION"),
    ).length,
  };

  const production = {
    plannedQuantity: input.productionPlans.reduce(
      (total, plan) => total + plan.targetQuantity,
      0,
    ),
    preparedQuantity: input.productionRecords.reduce(
      (total, record) => total + record.batch.producedQuantity,
      0,
    ),
    remainingQuantity: input.productionRecords.reduce(
      (total, record) =>
        total +
        record.declarations
          .filter((declaration) => declaration.disposition === "SUIVI_INVENDU")
          .reduce((sum, declaration) => sum + declaration.quantity, 0),
      0,
    ),
    lostQuantity: input.productionRecords.reduce(
      (total, record) =>
        total +
        record.declarations
          .filter((declaration) => declaration.disposition === "PERTE")
          .reduce((sum, declaration) => sum + declaration.quantity, 0),
      0,
    ),
  };

  let confirmedCents = 0;
  let pendingCents = 0;
  let failedCents = 0;
  for (const payment of input.payments) {
    if (payment.status === "CONFIRME_CAISSE" || payment.status === "CONFIRME_PROVIDER") {
      confirmedCents += payment.amountCents;
    } else if (payment.status === "EN_ATTENTE") {
      pendingCents += payment.amountCents;
    } else if (payment.status === "ECHOUEE") {
      failedCents += payment.amountCents;
    }
  }

  const deliveries = {
    total: input.deliveries.length,
    toAssign: countDeliveries(input.deliveries, "A_AFFECTER"),
    enRoute: countDeliveries(input.deliveries, "EN_ROUTE"),
    delivered: countDeliveries(input.deliveries, "LIVREE"),
    incident: countDeliveries(input.deliveries, "INCIDENT"),
  };

  const openSessions = input.cashSessions.filter((session) => session.status === "OUVERTE").length;
  const unexplainedVarianceCents = input.cashSessions
    .filter(
      (session) =>
        session.status === "CLOTUREE" &&
        session.differenceCents !== null &&
        session.differenceCents !== 0 &&
        session.justification.trim().length === 0,
    )
    .reduce((total, session) => total + Math.abs(session.differenceCents ?? 0), 0);

  let low = 0;
  let out = 0;
  let incoherent = 0;
  for (const ingredient of input.inventory.ingredients) {
    if (!ingredient.active) {
      continue;
    }
    const reading = readStock(ingredient, input.inventory.movements);
    if (reading.status === "RUPTURE") {
      out += 1;
    } else if (reading.status === "BAS") {
      low += 1;
    } else if (reading.status === "INCOHERENT") {
      incoherent += 1;
    }
  }

  const alerts: DashboardAlert[] = [];
  if (out > 0) {
    alerts.push({
      id: "stock-out",
      label: "Rupture de stock",
      detail: `${out} ingrédient${out > 1 ? "s" : ""} à zéro : vérifiez avant le service.`,
      tone: "danger",
      href: "/stocks",
    });
  } else if (low > 0) {
    alerts.push({
      id: "stock-low",
      label: "Stock bas",
      detail: `${low} ingrédient${low > 1 ? "s" : ""} sous le seuil.`,
      tone: "warning",
      href: "/stocks",
    });
  }
  if (incoherent > 0) {
    alerts.push({
      id: "stock-incoherent",
      label: "Stock incohérent",
      detail: `${incoherent} fiche${incoherent > 1 ? "s" : ""} à revoir : stock théorique négatif ou invalide.`,
      tone: "warning",
      href: "/stocks",
    });
  }
  if (deliveries.incident > 0) {
    alerts.push({
      id: "delivery-incident",
      label: "Livraisons en incident",
      detail: `${deliveries.incident} tournée${deliveries.incident > 1 ? "s" : ""} à reprendre avec l'équipe.`,
      tone: "warning",
      href: "/livraisons",
    });
  }
  if (unexplainedVarianceCents > 0) {
    alerts.push({
      id: "cash-variance",
      label: "Écart de caisse non justifié",
      detail: "Une clôture présente un écart sans motif : à expliquer avant validation.",
      tone: "danger",
      href: "/finances/cloture",
    });
  }
  if (pendingCents > 0) {
    alerts.push({
      id: "payments-pending",
      label: "Paiements en attente",
      detail: "Aucun paiement électronique n'est compté comme encaissé avant vérification.",
      tone: "warning",
      href: "/finances",
    });
  }

  const actions: DashboardAction[] = [];
  if (orders.drafts > 0) {
    actions.push({
      id: "orders-confirm",
      label: `Confirmer ${orders.drafts} commande${orders.drafts > 1 ? "s" : ""}`,
      detail: "Brouillons enregistrés sur cet appareil, à relire avant le service.",
      badge: `${orders.drafts}`,
      tone: "warning",
      href: "/commandes",
      icon: "orders",
      featured: true,
    });
  }
  if (deliveries.toAssign > 0) {
    actions.push({
      id: "deliveries-assign",
      label: `Assigner ${deliveries.toAssign} livraison${deliveries.toAssign > 1 ? "s" : ""}`,
      detail: "Aucun coursier n'est encore associé à ces tournées.",
      badge: "Livraison",
      tone: "sage",
      href: "/livraisons",
      icon: "delivery",
      featured: false,
    });
  }
  actions.push({
    id: openSessions > 0 ? "cash-close" : "cash-open",
    label: openSessions > 0 ? "Clôturer la caisse" : "Ouvrir la caisse",
    detail:
      openSessions > 0
        ? "Compter le fonds et justifier tout écart avant de fermer."
        : "Aucune session ouverte sur cet appareil.",
    badge: openSessions > 0 ? "Caisse ouverte" : "À ouvrir",
    tone: "neutral",
    href: openSessions > 0 ? "/finances/cloture" : "/finances/ouverture",
    icon: "cash",
    featured: false,
  });
  if (actions.length === 1 && orders.toHandle === 0) {
    actions.unshift({
      id: "orders-new",
      label: "Prendre une commande",
      detail: "Aucune action en attente : le service peut démarrer.",
      badge: "Nouvelle",
      tone: "sage",
      href: "/commandes/nouvelle",
      icon: "orders",
      featured: true,
    });
  }

  return {
    orders,
    production,
    payments: {
      confirmedCents,
      pendingCents,
      registeredCents: confirmedCents + pendingCents,
      failedCents,
    },
    deliveries,
    cash: { openSessions, unexplainedVarianceCents },
    stock: { low, out, incoherent },
    alerts,
    actions,
  };
}
