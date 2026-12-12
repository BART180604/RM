"use server";

import { redirect } from "next/navigation";
import { buildPublicCatalog } from "@/features/storefront/services/catalog-rules";
import { getCatalogRepository } from "@/features/storefront/services/catalog-repository";
import { getOrderRepository } from "@/features/storefront/services/order-repository";
import {
  buildOrder,
  createTrackingToken,
  parseSubmittedLines,
  rebuildLines,
  validateCheckout,
} from "@/features/storefront/services/order-rules";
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
 * les prix sont reconstruits depuis le catalogue du tenant, jamais reçus.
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

  let trackingToken: string;
  try {
    const source = await getCatalogRepository().load(resolved.tenant.tenantId);
    const catalog = buildPublicCatalog(source, {
      showUnavailable: resolved.site.config.menu.showUnavailable,
    });
    const lines = rebuildLines(parseSubmittedLines(formData.get("lines")), catalog, () =>
      crypto.randomUUID(),
    );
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
    const order = buildOrder({
      tenantSlug: slug,
      lines,
      checkout,
      trackingToken: createTrackingToken(),
      idempotencyKey,
      createdAt: new Date().toISOString(),
    });
    const saved = await getOrderRepository().create(resolved.tenant.tenantId, order);
    trackingToken = saved.trackingToken;
  } catch (caught) {
    return {
      error:
        caught instanceof Error
          ? caught.message
          : "La commande n'a pas pu être enregistrée.",
    };
  }

  redirect(`/r/${slug}/suivi/${trackingToken}`);
}
