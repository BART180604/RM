import type { Delivery } from "../types/deliveries.types";

export const deliveriesStorageKey = "restaumanager.delivery-records.v1";
export const deliveriesUpdatedEvent = "restaumanager:delivery-records-updated";

function isDelivery(value: unknown): value is Delivery {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const delivery = value as Partial<Delivery>;
  return (
    typeof delivery.id === "string" &&
    typeof delivery.orderId === "string" &&
    typeof delivery.address === "string" &&
    typeof delivery.slotLabel === "string" &&
    typeof delivery.status === "string" &&
    delivery.currency === "XOF" &&
    Array.isArray(delivery.timeline)
  );
}

export function parseDeliveries(raw: string | null): Delivery[] {
  if (!raw) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isDelivery) : [];
  } catch {
    return [];
  }
}

export function readDeliveries(): Delivery[] {
  return parseDeliveries(window.localStorage.getItem(deliveriesStorageKey));
}

export function saveDelivery(delivery: Delivery): Delivery[] {
  const deliveries = [delivery, ...readDeliveries().filter((item) => item.id !== delivery.id)].slice(0, 30);
  window.localStorage.setItem(deliveriesStorageKey, JSON.stringify(deliveries));
  window.dispatchEvent(new Event(deliveriesUpdatedEvent));
  return deliveries;
}

export function findDelivery(id: string): Delivery | undefined {
  return readDeliveries().find((delivery) => delivery.id === id);
}
