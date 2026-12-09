import type { CartLine } from "../types/cart.types";

export const cartUpdatedEvent = "restaumanager:storefront-cart-updated";

export function cartStorageKey(slug: string): string {
  return `restaumanager.storefront-cart.${slug}.v1`;
}

function isCartLine(value: unknown): value is CartLine {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const line = value as Partial<CartLine>;
  return (
    typeof line.id === "string" &&
    typeof line.itemId === "string" &&
    typeof line.name === "string" &&
    Number.isSafeInteger(line.quantity) &&
    typeof line.lineTotal === "object" &&
    line.lineTotal !== null &&
    Number.isSafeInteger(line.lineTotal.minorAmount) &&
    Array.isArray(line.selections)
  );
}

export function parseCartLines(raw: string | null): CartLine[] {
  if (!raw) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isCartLine) : [];
  } catch {
    return [];
  }
}

export function readCartLines(slug: string): CartLine[] {
  try {
    return parseCartLines(window.localStorage.getItem(cartStorageKey(slug)));
  } catch {
    return [];
  }
}

export function saveCartLines(slug: string, lines: readonly CartLine[]): void {
  try {
    window.localStorage.setItem(cartStorageKey(slug), JSON.stringify(lines));
  } catch {
    // Stockage indisponible : le panier reste valable pour la session.
  }
  window.dispatchEvent(new Event(cartUpdatedEvent));
}

export function clearCart(slug: string): void {
  try {
    window.localStorage.removeItem(cartStorageKey(slug));
  } catch {
    // Rien à effacer si le stockage est indisponible.
  }
  window.dispatchEvent(new Event(cartUpdatedEvent));
}
