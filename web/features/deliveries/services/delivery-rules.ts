import { assertXofAmount } from "@/shared/utils/formatPrice";
import type { CurrencyCode } from "../../catalog/types/catalog.types";
import type { Delivery, DeliveryStatus, DestinationType } from "../types/deliveries.types";

const allowedTransitions: Record<DeliveryStatus, DeliveryStatus[]> = {
  A_AFFECTER: ["EN_ROUTE", "INCIDENT"],
  EN_ROUTE: ["LIVREE", "INCIDENT"],
  LIVREE: [],
  INCIDENT: ["EN_ROUTE"],
};

const destinationTypes: DestinationType[] = ["bureau", "domicile", "autre"];

export function destinationTypeLabel(type: DestinationType): string {
  const labels: Record<DestinationType, string> = {
    bureau: "Bureau / entreprise",
    domicile: "Domicile",
    autre: "Autre lieu",
  };
  return labels[type];
}

export function createDelivery({
  id,
  orderId,
  orderLabel,
  customerLabel,
  phone,
  address,
  landmark,
  destinationType,
  slotLabel,
  paymentOnDeliveryCents,
  currency,
  createdAt,
}: {
  id: string;
  orderId: string;
  orderLabel: string;
  customerLabel: string;
  phone: string;
  address: string;
  landmark: string;
  destinationType: DestinationType;
  slotLabel: string;
  paymentOnDeliveryCents: number;
  currency: CurrencyCode;
  createdAt: string;
}): Delivery {
  assertXofAmount(paymentOnDeliveryCents, currency, "Paiement à la livraison");
  if (paymentOnDeliveryCents < 0) {
    throw new Error("Le montant à la livraison ne peut pas être négatif.");
  }
  if (!destinationTypes.includes(destinationType)) {
    throw new Error("Type de destination inconnu.");
  }
  for (const [label, value] of [
    ["client", customerLabel],
    ["téléphone", phone],
    ["adresse", address],
    ["créneau", slotLabel],
  ] as const) {
    if (value.trim().length === 0) {
      throw new Error(`Indiquez le ${label}.`);
    }
  }
  if (phone.replace(/\D/g, "").length < 8) {
    throw new Error("Le numéro de téléphone est trop court.");
  }

  return {
    id,
    orderId,
    orderLabel,
    customerLabel: customerLabel.trim(),
    phone: phone.trim(),
    address: address.trim(),
    landmark: landmark.trim(),
    destinationType,
    slotLabel: slotLabel.trim(),
    status: "A_AFFECTER",
    assignedTo: "",
    paymentOnDeliveryCents,
    currency,
    createdAt,
    timeline: [
      {
        id: `${id}-created`,
        label: "Livraison à affecter",
        detail: "Aucun livreur n'a pris en charge cette livraison.",
        createdAt,
      },
    ],
  };
}

export function transitionDelivery(
  delivery: Delivery,
  nextStatus: DeliveryStatus,
  { actor, note, at }: { actor: string; note: string; at: string },
): Delivery {
  if (!allowedTransitions[delivery.status].includes(nextStatus)) {
    throw new Error(`Transition refusée : ${delivery.status} → ${nextStatus}.`);
  }
  if (actor.trim().length === 0) {
    throw new Error("Indiquez l'auteur du changement de statut.");
  }

  const labels: Record<DeliveryStatus, string> = {
    A_AFFECTER: "Livraison à affecter",
    EN_ROUTE: "En route",
    LIVREE: "Livrée",
    INCIDENT: "Incident signalé",
  };

  return {
    ...delivery,
    status: nextStatus,
    assignedTo:
      nextStatus === "EN_ROUTE" && delivery.assignedTo.length === 0 ? actor.trim() : delivery.assignedTo,
    timeline: [
      ...delivery.timeline,
      {
        id: `${delivery.id}-${delivery.timeline.length + 1}`,
        label: labels[nextStatus],
        detail: note.trim() || `Statut modifié par ${actor.trim()}.`,
        createdAt: at,
      },
    ],
  };
}

export function groupDeliveriesBySlot(deliveries: Delivery[]): { slot: string; deliveries: Delivery[] }[] {
  const groups = new Map<string, Delivery[]>();
  for (const delivery of deliveries) {
    const current = groups.get(delivery.slotLabel) ?? [];
    current.push(delivery);
    groups.set(delivery.slotLabel, current);
  }
  return [...groups.entries()]
    .sort(([left], [right]) => left.localeCompare(right, "fr-FR"))
    .map(([slot, items]) => ({ slot, deliveries: items }));
}
