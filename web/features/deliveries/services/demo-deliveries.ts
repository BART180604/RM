import { createDelivery, transitionDelivery } from "./delivery-rules";
import type { Delivery } from "../types/deliveries.types";

const created = createDelivery({
  id: "LIV-DEMO-301",
  orderId: "CMD-DEMO-1041",
  orderLabel: "CMD-DEMO-1041",
  customerLabel: "Service port",
  phone: "01 23 45 67 89",
  address: "Port de Cotonou",
  landmark: "Accueil, bâtiment administratif",
  destinationType: "bureau",
  slotLabel: "11h30 – 12h30",
  paymentOnDeliveryCents: 0,
  currency: "XOF",
  createdAt: "2026-11-29T10:05:00.000Z",
});

const enRoute = transitionDelivery(created, "EN_ROUTE", {
  actor: "Livreur du jour",
  note: "Colis récupéré en cuisine.",
  at: "2026-11-29T11:35:00.000Z",
});

const second = createDelivery({
  id: "LIV-DEMO-302",
  orderId: "CMD-DEMO-DEMO2",
  orderLabel: "CMD-DEMO-DEMO2",
  customerLabel: "Agence CNSS",
  phone: "97 12 34 56",
  address: "CNSS Cotonou",
  landmark: "Guichet 4",
  destinationType: "bureau",
  slotLabel: "12h30 – 13h30",
  paymentOnDeliveryCents: 2500,
  currency: "XOF",
  createdAt: "2026-11-29T10:40:00.000Z",
});

export const demoDeliveries: Delivery[] = [enRoute, second];

export function findDemoDelivery(id: string): Delivery | undefined {
  return demoDeliveries.find((delivery) => delivery.id === id);
}
