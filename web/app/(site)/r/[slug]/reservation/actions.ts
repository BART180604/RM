"use server";

import { createPublicReservation } from "@/features/storefront/services/public-reservation-api";
import type { ReservationActionState } from "@/features/storefront/types/reservation.types";

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export async function createReservationAction(
  slug: string,
  _state: ReservationActionState,
  formData: FormData,
): Promise<ReservationActionState> {
  const clientName = text(formData, "clientName");
  const phone = text(formData, "phone");
  const reservedAt = text(formData, "reservedAt");
  const covers = Number(text(formData, "covers"));
  const idempotencyKey = text(formData, "idempotencyKey");

  if (clientName.length < 2) {
    return { status: "error", message: "Indiquez votre nom (2 caractères minimum)." };
  }
  if (phone.length < 6) {
    return { status: "error", message: "Indiquez un téléphone joignable." };
  }
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(reservedAt)) {
    return { status: "error", message: "Choisissez une date et une heure." };
  }
  if (!Number.isSafeInteger(covers) || covers < 1 || covers > 40) {
    return { status: "error", message: "Nombre de couverts invalide (1 à 40)." };
  }
  if (idempotencyKey.length < 8) {
    return { status: "error", message: "Formulaire expiré : rechargez la page avant d'envoyer." };
  }

  const result = await createPublicReservation(slug, {
    clientName,
    phone,
    reservedAt,
    covers,
    preferences: text(formData, "preferences") || undefined,
    notes: text(formData, "notes") || undefined,
    idempotencyKey,
  });

  return result.ok
    ? {
        status: "success",
        message: "Demande reçue. La maison vous confirmera par téléphone.",
      }
    : { status: "error", message: result.message };
}
