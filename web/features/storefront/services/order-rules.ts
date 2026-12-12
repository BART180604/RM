import { findPublicItem } from "./catalog-rules";
import { buildCartLine, cartTotals, resolveSelections } from "./cart-rules";
import type { CartLine, SubmittedCartLine } from "../types/cart.types";
import type { PublicCatalog } from "../types/catalog.types";
import {
  orderChannels,
  orderChannelLabels,
  orderStatusLabels,
  type CheckoutInput,
  type OrderStatus,
  type PublicOrder,
} from "../types/order.types";

export const trackingTokenPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const maxCartLines = 30;

export function validateCheckout(input: CheckoutInput): Record<string, string> {
  const errors: Record<string, string> = {};
  if (input.customerName.trim().length < 2) {
    errors.customerName = "Indiquez votre nom (2 caractères minimum).";
  }
  const phone = input.customerPhone.replace(/[\s().-]/g, "");
  if (!/^\+?\d{6,15}$/.test(phone)) {
    errors.customerPhone = "Indiquez un téléphone joignable.";
  }
  if (!orderChannels.includes(input.channel)) {
    errors.channel = "Choisissez un mode de service.";
  }
  if (input.channel === "SUR_PLACE" && input.tableLabel.trim().length === 0) {
    errors.tableLabel = "Indiquez votre table ou votre zone.";
  }
  if (input.channel === "LIVRAISON" && input.deliveryAddress.trim().length < 5) {
    errors.deliveryAddress = "Indiquez l'adresse de livraison.";
  }
  if (input.note.trim().length > 500) {
    errors.note = "La note est limitée à 500 caractères.";
  }
  return errors;
}

export function createTrackingToken(generate: () => string = () => crypto.randomUUID()): string {
  const token = generate();
  if (!trackingTokenPattern.test(token)) {
    throw new Error("Le jeton de suivi doit être un identifiant aléatoire.");
  }
  return token;
}

export function orderReference(createdAt: string, token: string): string {
  const day = createdAt.slice(0, 10).replace(/-/g, "");
  const suffix = token.replace(/-/g, "").slice(0, 6).toUpperCase();
  return `CMD-${day}-${suffix}`;
}

export function isSubmittedCartLine(value: unknown): value is SubmittedCartLine {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const line = value as Partial<SubmittedCartLine>;
  return (
    typeof line.itemId === "string" &&
    Number.isSafeInteger(line.quantity) &&
    Array.isArray(line.choiceIds) &&
    line.choiceIds.every((id) => typeof id === "string") &&
    (line.instruction === undefined || typeof line.instruction === "string")
  );
}

export function parseSubmittedLines(raw: FormDataEntryValue | null): SubmittedCartLine[] {
  if (typeof raw !== "string") {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isSubmittedCartLine) : [];
  } catch {
    return [];
  }
}

/**
 * Reconstruit les lignes côté serveur : le navigateur ne fournit que des
 * identifiants de plats et de choix, jamais un montant.
 */
export function rebuildLines(
  submitted: readonly SubmittedCartLine[],
  catalog: PublicCatalog,
  newId: () => string,
): CartLine[] {
  if (submitted.length === 0) {
    throw new Error("Le panier est vide.");
  }
  if (submitted.length > maxCartLines) {
    throw new Error("Trop de lignes dans le panier.");
  }
  return submitted.map((line) => {
    const item = findPublicItem(catalog, line.itemId);
    if (!item) {
      throw new Error("Un plat du panier n'existe plus dans la carte.");
    }
    if (!item.available) {
      throw new Error(`${item.name} n'est pas disponible.`);
    }
    const { selections, errors } = resolveSelections(item, line.choiceIds);
    if (errors.length > 0) {
      throw new Error(errors[0]);
    }
    return buildCartLine({
      id: newId(),
      item,
      selections,
      quantity: line.quantity,
      instruction: line.instruction,
    });
  });
}

export const trackingValidityDays = 30;

export function trackingExpiry(createdAt: string): string {
  return new Date(new Date(createdAt).getTime() + trackingValidityDays * 86_400_000).toISOString();
}

export function isTrackingExpired(order: { trackingExpiresAt: string }, now = new Date()): boolean {
  return new Date(order.trackingExpiresAt).getTime() <= now.getTime();
}

export function buildOrder(input: {
  tenantSlug: string;
  lines: readonly CartLine[];
  checkout: CheckoutInput;
  trackingToken: string;
  idempotencyKey: string;
  createdAt: string;
}): PublicOrder {
  if (input.lines.length === 0) {
    throw new Error("Le panier est vide.");
  }
  if (input.idempotencyKey.trim().length < 8) {
    throw new Error("Clé d'idempotence requise.");
  }
  if (!trackingTokenPattern.test(input.trackingToken)) {
    throw new Error("Jeton de suivi invalide.");
  }
  const errors = validateCheckout(input.checkout);
  if (Object.keys(errors).length > 0) {
    throw new Error(Object.values(errors)[0]);
  }

  return {
    reference: orderReference(input.createdAt, input.trackingToken),
    idempotencyKey: input.idempotencyKey.trim(),
    tenantSlug: input.tenantSlug,
    trackingToken: input.trackingToken,
    status: "RECUE",
    customerName: input.checkout.customerName.trim(),
    customerPhone: input.checkout.customerPhone.trim(),
    channel: input.checkout.channel,
    tableLabel: input.checkout.tableLabel.trim(),
    deliveryAddress: input.checkout.deliveryAddress.trim(),
    note: input.checkout.note.trim().slice(0, 500),
    lines: input.lines,
    total: cartTotals(input.lines),
    createdAt: input.createdAt,
    trackingExpiresAt: trackingExpiry(input.createdAt),
    history: [
      {
        at: input.createdAt,
        label: `Commande reçue · ${orderChannelLabels[input.checkout.channel]}`,
      },
    ],
  };
}

/** Un lien de suivi partagé ne doit pas exposer le téléphone complet. */
export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length <= 4) {
    return "••••";
  }
  return `${"•".repeat(digits.length - 4)}${digits.slice(-4)}`;
}

/**
 * Cycle de vie d'une commande du site : aucune dimension n'est fusionnée,
 * et un état terminal ne se réécrit pas.
 */
export const orderTransitions: Record<OrderStatus, readonly OrderStatus[]> = {
  RECUE: ["EN_PREPARATION", "ANNULEE"],
  EN_PREPARATION: ["PRETE", "ANNULEE"],
  PRETE: ["SERVIE"],
  SERVIE: [],
  ANNULEE: [],
};

export function nextOrderStatuses(status: OrderStatus): readonly OrderStatus[] {
  return orderTransitions[status] ?? [];
}

export function transitionOrder(
  order: PublicOrder,
  to: OrderStatus,
  input: { actor: string; reason?: string; now?: string },
): PublicOrder {
  if (!orderTransitions[order.status].includes(to)) {
    throw new Error(
      `Transition refusée : ${orderStatusLabels[order.status]} ne peut pas devenir ${orderStatusLabels[to]}.`,
    );
  }
  const reason = (input.reason ?? "").trim();
  if (to === "ANNULEE" && reason.length < 3) {
    throw new Error("Indiquez un motif d'annulation (3 caractères minimum).");
  }
  const actor = input.actor.trim();
  if (actor.length < 2) {
    throw new Error("Indiquez l'auteur du changement.");
  }
  const at = input.now ?? new Date().toISOString();
  return {
    ...order,
    status: to,
    history: [
      ...order.history,
      {
        at,
        label: `${orderStatusLabels[to]}${reason ? ` · ${reason}` : ""} (${actor})`,
      },
    ],
  };
}
