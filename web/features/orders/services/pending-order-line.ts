import type { OrderLine } from "../types/order-draft";

/**
 * Relais local entre la carte et la composition d'une commande.
 * La ligne est déjà figée (nom, prix, options) : aucune règle du lot Commandes
 * n'est réévaluée à l'arrivée, et rien ne quitte l'appareil.
 */
export const pendingOrderLineStorageKey = "restaumanager.pending-order-line.v1";

export function stagePendingOrderLine(line: OrderLine): void {
  try {
    window.sessionStorage.setItem(pendingOrderLineStorageKey, JSON.stringify(line));
  } catch {
    // Session storage indisponible : la carte reste consultable, l'ajout est refusé proprement.
  }
}

export function readPendingOrderLine(): OrderLine | null {
  try {
    const raw = window.sessionStorage.getItem(pendingOrderLineStorageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as OrderLine;
    if (
      parsed &&
      typeof parsed.id === "string" &&
      typeof parsed.nameSnapshot === "string" &&
      Array.isArray(parsed.options)
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function clearPendingOrderLine(): void {
  try {
    window.sessionStorage.removeItem(pendingOrderLineStorageKey);
  } catch {
    // Rien à effacer si le stockage est indisponible.
  }
}
