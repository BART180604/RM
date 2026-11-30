import type { DeliveryStatus } from "../types/deliveries.types";

type StatusTone = "neutral" | "success" | "warning" | "danger" | "sage" | "lavender";

const labels: Record<DeliveryStatus, string> = {
  A_AFFECTER: "À affecter",
  EN_ROUTE: "En route",
  LIVREE: "Livrée",
  INCIDENT: "Incident",
};

const tones: Record<DeliveryStatus, StatusTone> = {
  A_AFFECTER: "warning",
  EN_ROUTE: "sage",
  LIVREE: "success",
  INCIDENT: "danger",
};

export function deliveryStatusLabel(status: DeliveryStatus): string {
  return labels[status];
}

export function deliveryStatusTone(status: DeliveryStatus): StatusTone {
  return tones[status];
}
