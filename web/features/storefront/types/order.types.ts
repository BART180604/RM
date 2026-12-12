import type { CartLine } from "./cart.types";
import type { Money } from "./money.types";

export const orderStatuses = [
  "RECUE",
  "EN_PREPARATION",
  "PRETE",
  "SERVIE",
  "ANNULEE",
] as const;
export type OrderStatus = (typeof orderStatuses)[number];

export const orderChannels = ["SUR_PLACE", "A_EMPORTER", "LIVRAISON"] as const;
export type OrderChannel = (typeof orderChannels)[number];

export const orderChannelLabels: Record<OrderChannel, string> = {
  SUR_PLACE: "Sur place",
  A_EMPORTER: "À emporter",
  LIVRAISON: "Livraison",
};

export const orderStatusLabels: Record<OrderStatus, string> = {
  RECUE: "Reçue",
  EN_PREPARATION: "En préparation",
  PRETE: "Prête",
  SERVIE: "Servie",
  ANNULEE: "Annulée",
};

export type CheckoutInput = {
  customerName: string;
  customerPhone: string;
  channel: OrderChannel;
  tableLabel: string;
  deliveryAddress: string;
  note: string;
};

export type OrderHistoryEntry = {
  at: string;
  label: string;
};

/**
 * Vue publique d'une commande. Elle ne contient aucune donnée interne
 * (auteur, caisse, statut de paiement prestataire) et n'est accessible
 * que par jeton de suivi.
 */
export type PublicOrder = {
  reference: string;
  idempotencyKey: string;
  tenantSlug: string;
  trackingToken: string;
  status: OrderStatus;
  customerName: string;
  customerPhone: string;
  channel: OrderChannel;
  tableLabel: string;
  deliveryAddress: string;
  note: string;
  lines: readonly CartLine[];
  total: Money;
  createdAt: string;
  trackingExpiresAt: string;
  history: readonly OrderHistoryEntry[];
};

export type OrderActionState = {
  error: string;
};
