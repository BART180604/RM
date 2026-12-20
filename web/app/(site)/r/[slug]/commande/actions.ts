"use server";

import { redirect } from "next/navigation";
import { createPublicOrder } from "@/features/storefront/services/public-order-api";
import { parseSubmittedLines, validateCheckout } from "@/features/storefront/services/order-rules";
import { resolvePublishedSite } from "@/features/storefront/services/site-context";
import {
  orderChannels,
  type CheckoutInput,
  type OrderActionState,
  type OrderChannel,
} from "@/features/storefront/types/order.types";

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function channelOf(value: string): OrderChannel {
  return (orderChannels as readonly string[]).includes(value)
    ? (value as OrderChannel)
    : "A_EMPORTER";
}

/**
 * Le navigateur ne soumet que des identifiants de plats et de choix :
 * l'API publique reconstruit prix et noms depuis le catalogue serveur.
 */
export async function createOrderAction(
  slug: string,
  _state: OrderActionState,
  formData: FormData,
): Promise<OrderActionState> {
  const resolved = await resolvePublishedSite(slug);
  if (!resolved) {
    return { error: "Restaurant introuvable." };
  }
  if (!resolved.site) {
    return { error: "Le site de ce restaurant n'est pas publié." };
  }

  const checkout: CheckoutInput = {
    customerName: text(formData, "customerName"),
    customerPhone: text(formData, "customerPhone"),
    channel: channelOf(text(formData, "channel")),
    tableLabel: text(formData, "tableLabel"),
    deliveryAddress: text(formData, "deliveryAddress"),
    note: text(formData, "note"),
  };
  const errors = validateCheckout(checkout);
  if (Object.keys(errors).length > 0) {
    return { error: Object.values(errors)[0] };
  }

  const idempotencyKey = text(formData, "idempotencyKey");
  if (idempotencyKey.length < 8) {
    return { error: "Formulaire expiré : rechargez la page avant d'envoyer." };
  }
  const lines = parseSubmittedLines(formData.get("lines"));
  if (lines.length === 0) {
    return { error: "Votre panier est vide." };
  }

  const result = await createPublicOrder(slug, {
    channel: checkout.channel,
    customerName: checkout.customerName,
    customerPhone: checkout.customerPhone,
    tableLabel: checkout.tableLabel,
    deliveryAddress: checkout.deliveryAddress,
    notes: checkout.note,
    lines,
    idempotencyKey,
  });
  if (!result.ok) {
    return { error: result.message };
  }
  redirect(`/r/${slug}/suivi/${result.trackingToken}`);
}
