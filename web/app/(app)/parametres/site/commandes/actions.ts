"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getOrderRepository } from "@/features/storefront/services/order-repository";
import {
  orderStatuses,
  type OrderStatus,
} from "@/features/storefront/types/order.types";
import { demoTenantBrand } from "@/features/tenants/services/tenant-brand";

/**
 * Le tenant vient du serveur (session à venir), jamais du formulaire.
 * Toute erreur revient sur la file avec un message lisible.
 */
export async function advanceOrderAction(reference: string, formData: FormData): Promise<void> {
  const tenantId = demoTenantBrand.tenantId;
  const to = String(formData.get("status") ?? "");
  const reason = String(formData.get("reason") ?? "");

  try {
    if (!(orderStatuses as readonly string[]).includes(to)) {
      throw new Error("Statut inconnu.");
    }
    await getOrderRepository().updateStatus(tenantId, reference, to as OrderStatus, {
      actor: "Propriétaire",
      reason,
    });
  } catch (caught) {
    const message =
      caught instanceof Error ? caught.message : "Le changement n'a pas pu être enregistré.";
    redirect(`/parametres/site/commandes?erreur=${encodeURIComponent(message)}`);
  }

  revalidatePath("/parametres/site/commandes");
  redirect("/parametres/site/commandes");
}
