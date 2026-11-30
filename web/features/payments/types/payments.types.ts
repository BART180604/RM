import type { CurrencyCode } from "../../catalog/types/catalog.types";

export type PaymentMethod = "especes" | "mobile-money" | "carte" | "cheque";

export type PaymentStatus =
  | "EN_ATTENTE"
  | "CONFIRME_CAISSE"
  | "CONFIRME_PROVIDER"
  | "ECHOUEE"
  | "REMBOURSEE";

export type PaymentOutcome = "EN_ATTENTE" | "CONFIRME_CAISSE" | "CONFIRME_PROVIDER" | "REMBOURSE";

export type PaymentEvent = {
  id: string;
  label: string;
  detail: string;
  createdAt: string;
};

export type Payment = {
  id: string;
  orderId: string;
  orderLabel: string;
  idempotencyKey: string;
  method: PaymentMethod;
  amountCents: number;
  currency: CurrencyCode;
  status: PaymentStatus;
  reference: string;
  provider: string | null;
  createdAt: string;
  confirmedAt: string | null;
  history: PaymentEvent[];
};

export type PaymentAllocation = {
  method: PaymentMethod;
  amountCents: number;
  reference: string;
};

export type CorrectionKind = "ANNULATION" | "REMBOURSEMENT";

export type PaymentCorrection = {
  id: string;
  paymentId: string;
  kind: CorrectionKind;
  amountCents: number;
  currency: CurrencyCode;
  reason: string;
  author: string;
  createdAt: string;
};
