import type { CurrencyCode } from "../../catalog/types/catalog.types";

export type DeliveryStatus = "A_AFFECTER" | "EN_ROUTE" | "LIVREE" | "INCIDENT";
export type DestinationType = "bureau" | "domicile" | "autre";

export type DeliveryEvent = {
  id: string;
  label: string;
  detail: string;
  createdAt: string;
};

export type Delivery = {
  id: string;
  orderId: string;
  orderLabel: string;
  customerLabel: string;
  phone: string;
  address: string;
  landmark: string;
  destinationType: DestinationType;
  slotLabel: string;
  status: DeliveryStatus;
  assignedTo: string;
  paymentOnDeliveryCents: number;
  currency: CurrencyCode;
  createdAt: string;
  timeline: DeliveryEvent[];
};
