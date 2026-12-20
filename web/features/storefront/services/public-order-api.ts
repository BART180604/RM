import type { OrderChannel } from "../types/order.types";
import type { SubmittedCartLine } from "../types/cart.types";
import { publicApiUrl } from "./public-api";

const channelToApi: Record<OrderChannel, string> = {
  SUR_PLACE: "ON_SITE",
  A_EMPORTER: "TAKEAWAY",
  LIVRAISON: "DELIVERY",
};

export async function createPublicOrder(
  slug: string,
  input: {
    channel: OrderChannel;
    customerName: string;
    customerPhone: string;
    tableLabel?: string;
    deliveryAddress?: string;
    notes?: string;
    lines: readonly SubmittedCartLine[];
    idempotencyKey: string;
  },
): Promise<{ ok: true; trackingToken: string } | { ok: false; message: string }> {
  try {
    const response = await fetch(
      `${publicApiUrl()}/site/public/${encodeURIComponent(slug)}/orders`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          channel: channelToApi[input.channel],
          customerName: input.customerName,
          customerPhone: input.customerPhone,
          tableLabel: input.tableLabel || undefined,
          deliveryAddress: input.deliveryAddress || undefined,
          notes: input.notes || undefined,
          lines: input.lines.map((line) => ({
            productId: line.itemId,
            quantity: line.quantity,
            optionIds: line.choiceIds,
            instruction: line.instruction || undefined,
          })),
          idempotencyKey: input.idempotencyKey,
        }),
      },
    );
    const data = (await response.json().catch(() => null)) as
      | { trackingToken?: unknown; message?: unknown; error?: { message?: unknown } }
      | null;
    if (!response.ok) {
      return {
        ok: false,
        message:
          (typeof data?.error?.message === "string" && data.error.message) ||
          (typeof data?.message === "string" && data.message) ||
          "La commande n'a pas pu être enregistrée.",
      };
    }
    if (typeof data?.trackingToken !== "string") {
      return { ok: false, message: "Réponse inattendue du service." };
    }
    return { ok: true, trackingToken: data.trackingToken };
  } catch {
    return {
      ok: false,
      message: "Le service ne répond pas pour l'instant. Réessayez dans un instant.",
    };
  }
}

export type ApiTrackedOrder = {
  id: string;
  number: number;
  channel: string;
  states: {
    orderState: string;
    preparationState: string;
    fulfilmentState: string;
    paymentState: string;
  };
  totalCents: number;
  currency: string;
  requestedFor: string | null;
  createdAt: string;
  lines: Array<{ name: string; quantity: number; lineTotalCents: number }>;
};

export async function fetchPublicOrder(
  slug: string,
  token: string,
): Promise<ApiTrackedOrder | null> {
  try {
    const response = await fetch(
      `${publicApiUrl()}/site/public/${encodeURIComponent(slug)}/orders/${encodeURIComponent(token)}`,
      { cache: "no-store" },
    );
    if (!response.ok) {
      return null;
    }
    return (await response.json()) as ApiTrackedOrder;
  } catch {
    return null;
  }
}
