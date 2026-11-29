import type { OrderStatuses } from "../types/order-draft";

type Tone = "neutral" | "success" | "warning" | "danger" | "sage" | "lavender";

const labels: Record<string, string> = {
  BROUILLON_LOCAL: "Brouillon local",
  CONFIRME: "Confirmée",
  ANNULE: "Annulée",
  NON_TRANSMISE: "Non transmise",
  A_PREPARER: "À préparer",
  EN_PREPARATION: "En préparation",
  PRETE: "Prête",
  NON_PREVUE: "Non prévue",
  A_LIVRER: "À livrer",
  EN_ROUTE: "En route",
  LIVREE: "Livrée",
  EN_ATTENTE: "En attente",
  CONFIRME_CAISSE: "Confirmée caisse",
  CONFIRME_PROVIDER: "Confirmée prestataire",
  REMBOURSE: "Remboursée",
};

const tones: Record<string, Tone> = {
  BROUILLON_LOCAL: "lavender",
  CONFIRME: "success",
  ANNULE: "danger",
  NON_TRANSMISE: "neutral",
  A_PREPARER: "warning",
  EN_PREPARATION: "sage",
  PRETE: "success",
  NON_PREVUE: "neutral",
  A_LIVRER: "warning",
  EN_ROUTE: "sage",
  LIVREE: "success",
  EN_ATTENTE: "warning",
  CONFIRME_CAISSE: "success",
  CONFIRME_PROVIDER: "success",
  REMBOURSE: "danger",
};

export function statusLabel(value: string): string {
  return labels[value] ?? value;
}

export function statusTone(value: string): Tone {
  return tones[value] ?? "neutral";
}

export function statusEntries(statuses: OrderStatuses) {
  return [
    { key: "orderState", label: "Commande", value: statuses.orderState },
    { key: "preparationState", label: "Préparation", value: statuses.preparationState },
    { key: "fulfilmentState", label: "Livraison", value: statuses.fulfilmentState },
    { key: "paymentState", label: "Paiement", value: statuses.paymentState },
  ];
}
