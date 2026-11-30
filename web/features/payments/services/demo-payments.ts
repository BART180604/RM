import { createPayment } from "./payment-rules";
import type { Payment } from "../types/payments.types";

function demoPayment({
  id,
  orderId,
  orderLabel,
  method,
  amountCents,
  status,
  reference,
  createdAt,
}: {
  id: string;
  orderId: string;
  orderLabel: string;
  method: Payment["method"];
  amountCents: number;
  status: Payment["status"];
  reference: string;
  createdAt: string;
}): Payment {
  const payment = createPayment({
    id,
    orderId,
    orderLabel,
    idempotencyKey: `${id}-demo-key`,
    method,
    amountCents,
    currency: "XOF",
    reference,
    provider: method === "mobile-money" ? "mobile-money-demo" : null,
    createdAt,
  });
  return {
    ...payment,
    status,
    confirmedAt: status === "EN_ATTENTE" || status === "ECHOUEE" ? null : createdAt,
    history: [
      ...payment.history,
      {
        id: `${id}-demo-state`,
        label: `État démonstration : ${status}`,
        detail: "Aucune confirmation prestataire réelle n'a été reçue par le client.",
        createdAt,
      },
    ],
  };
}

export const demoPayments: Payment[] = [
  demoPayment({
    id: "PAY-DEMO-201",
    orderId: "CMD-DEMO-1042",
    orderLabel: "Comptoir Plateau",
    method: "especes",
    amountCents: 2000,
    status: "CONFIRME_CAISSE",
    reference: "",
    createdAt: "2026-11-29T10:30:00.000Z",
  }),
  demoPayment({
    id: "PAY-DEMO-205",
    orderId: "CMD-DEMO-1042",
    orderLabel: "Comptoir Plateau",
    method: "mobile-money",
    amountCents: 1600,
    status: "CONFIRME_PROVIDER",
    reference: "TXN-DEMO-205",
    createdAt: "2026-11-29T10:31:00.000Z",
  }),
  demoPayment({
    id: "PAY-DEMO-202",
    orderId: "CMD-DEMO-1041",
    orderLabel: "Livraison Port de Cotonou",
    method: "mobile-money",
    amountCents: 4000,
    status: "EN_ATTENTE",
    reference: "TXN-DEMO-202",
    createdAt: "2026-11-29T10:20:00.000Z",
  }),
  demoPayment({
    id: "PAY-DEMO-203",
    orderId: "CMD-DEMO-1041",
    orderLabel: "Livraison Port de Cotonou",
    method: "especes",
    amountCents: 4400,
    status: "CONFIRME_CAISSE",
    reference: "",
    createdAt: "2026-11-29T10:25:00.000Z",
  }),
  demoPayment({
    id: "PAY-DEMO-204",
    orderId: "CMD-DEMO-1040",
    orderLabel: "À emporter",
    method: "especes",
    amountCents: 2200,
    status: "CONFIRME_CAISSE",
    reference: "",
    createdAt: "2026-11-29T09:50:00.000Z",
  }),
];

export function findDemoPayment(id: string): Payment | undefined {
  return demoPayments.find((payment) => payment.id === id);
}
