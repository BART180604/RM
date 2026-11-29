import type { LeftoverDisposition, WasteReason } from "../types/production.types";

const reasonLabels: Record<WasteReason, string> = {
  OVERPRODUCTION: "Surproduction",
  SPOILAGE: "Détérioration",
  PREPARATION_ERROR: "Erreur de préparation",
  CUSTOMER_RETURN: "Retour client",
  OTHER: "Autre motif",
};

const dispositionLabels: Record<LeftoverDisposition, string> = {
  SUIVI_INVENDU: "Suivi comme invendu",
  PERTE: "Déclaré perte",
};

export function formatWasteReason(reason: WasteReason): string {
  return reasonLabels[reason];
}

export function formatDisposition(disposition: LeftoverDisposition): string {
  return dispositionLabels[disposition];
}

export function formatServiceMoment(iso: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Africa/Porto-Novo",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function formatServiceDay(isoDate: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Africa/Porto-Novo",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${isoDate}T12:00:00Z`));
}
