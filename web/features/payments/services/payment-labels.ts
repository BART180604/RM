import type { PaymentOutcome, PaymentStatus } from "../types/payments.types";

type StatusTone = "neutral" | "success" | "warning" | "danger" | "sage" | "lavender";

const statusLabels: Record<PaymentStatus, string> = {
  EN_ATTENTE: "En attente",
  CONFIRME_CAISSE: "Confirmé caisse",
  CONFIRME_PROVIDER: "Confirmé prestataire",
  ECHOUEE: "Échoué",
  REMBOURSEE: "Remboursé",
};

const statusTones: Record<PaymentStatus, StatusTone> = {
  EN_ATTENTE: "warning",
  CONFIRME_CAISSE: "success",
  CONFIRME_PROVIDER: "sage",
  ECHOUEE: "danger",
  REMBOURSEE: "lavender",
};

const outcomeLabels: Record<PaymentOutcome, string> = {
  EN_ATTENTE: "Paiement en attente",
  CONFIRME_CAISSE: "Réglé à la caisse",
  CONFIRME_PROVIDER: "Réglé et vérifié prestataire",
  REMBOURSE: "Remboursé",
};

const outcomeTones: Record<PaymentOutcome, StatusTone> = {
  EN_ATTENTE: "warning",
  CONFIRME_CAISSE: "success",
  CONFIRME_PROVIDER: "sage",
  REMBOURSE: "lavender",
};

export function paymentStatusLabel(status: PaymentStatus): string {
  return statusLabels[status];
}

export function paymentStatusTone(status: PaymentStatus): StatusTone {
  return statusTones[status];
}

export function paymentOutcomeLabel(outcome: PaymentOutcome): string {
  return outcomeLabels[outcome];
}

export function paymentOutcomeTone(outcome: PaymentOutcome): StatusTone {
  return outcomeTones[outcome];
}
