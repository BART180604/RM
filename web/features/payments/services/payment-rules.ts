import { assertXofAmount, formatXofAmount } from "@/shared/utils/formatPrice";
import type { CurrencyCode } from "../../catalog/types/catalog.types";
import type {
  CorrectionKind,
  Payment,
  PaymentAllocation,
  PaymentCorrection,
  PaymentMethod,
  PaymentOutcome,
  PaymentStatus,
} from "../types/payments.types";

const recognizedStatuses: PaymentStatus[] = ["CONFIRME_CAISSE", "CONFIRME_PROVIDER"];
const electronicMethods: PaymentMethod[] = ["mobile-money", "carte"];

export function isElectronicPayment(method: PaymentMethod): boolean {
  return electronicMethods.includes(method);
}

export function paymentMethodLabel(method: PaymentMethod): string {
  const labels: Record<PaymentMethod, string> = {
    especes: "Espèces",
    "mobile-money": "Mobile money",
    carte: "Carte",
    cheque: "Chèque",
  };
  return labels[method];
}

export function formatPaymentAmount(amountCents: number, currency: CurrencyCode): string {
  return formatXofAmount(amountCents, currency);
}

function isRecognized(status: PaymentStatus): boolean {
  return recognizedStatuses.includes(status);
}

export function calculateCoveredCents(orderTotalCents: number, payments: Payment[], currency: CurrencyCode): number {
  assertXofAmount(orderTotalCents, currency, "Total commande");
  return payments.reduce(
    (total, payment) => (isRecognized(payment.status) ? total + payment.amountCents : total),
    0,
  );
}

export function calculateRemainingCents(orderTotalCents: number, payments: Payment[], currency: CurrencyCode): number {
  const remaining = orderTotalCents - calculateCoveredCents(orderTotalCents, payments, currency);
  if (remaining < 0) {
    throw new Error("Les paiements reconnus dépassent le total de la commande.");
  }
  return remaining;
}

export function validateAllocations(
  orderTotalCents: number,
  allocations: PaymentAllocation[],
  currency: CurrencyCode,
): PaymentAllocation[] {
  assertXofAmount(orderTotalCents, currency, "Total commande");
  if (allocations.length === 0) {
    throw new Error("Ajoutez au moins un moyen de paiement.");
  }

  let sum = 0;
  const normalized = allocations.map((allocation) => {
    assertXofAmount(allocation.amountCents, currency, "Montant du paiement");
    if (allocation.amountCents <= 0) {
      throw new Error("Chaque part doit être supérieure à zéro.");
    }
    sum += allocation.amountCents;
    return {
      method: allocation.method,
      amountCents: allocation.amountCents,
      reference: allocation.reference.trim(),
    };
  });

  if (sum > orderTotalCents) {
    throw new Error("La répartition dépasse le total à encaisser.");
  }
  return normalized;
}

export function createPayment({
  id,
  orderId,
  orderLabel,
  idempotencyKey,
  method,
  amountCents,
  currency,
  reference,
  provider,
  createdAt,
}: {
  id: string;
  orderId: string;
  orderLabel: string;
  idempotencyKey: string;
  method: PaymentMethod;
  amountCents: number;
  currency: CurrencyCode;
  reference: string;
  provider: string | null;
  createdAt: string;
}): Payment {
  assertXofAmount(amountCents, currency, "Montant du paiement");
  if (amountCents <= 0) {
    throw new Error("Le montant du paiement doit être positif.");
  }
  if (idempotencyKey.trim().length === 0) {
    throw new Error("Une clé d'idempotence est requise.");
  }

  const status: PaymentStatus = isElectronicPayment(method) ? "EN_ATTENTE" : "CONFIRME_CAISSE";
  const label = isElectronicPayment(method)
    ? "Paiement enregistré, en attente de confirmation prestataire"
    : "Paiement confirmé à la caisse";

  return {
    id,
    orderId,
    orderLabel,
    idempotencyKey,
    method,
    amountCents,
    currency,
    status,
    reference: reference.trim(),
    provider,
    createdAt,
    confirmedAt: isElectronicPayment(method) ? null : createdAt,
    history: [{ id: `${id}-created`, label, detail: `Aucune confirmation du prestataire n'a été reçue.`, createdAt }],
  };
}

export function visiblePaymentOutcome(
  orderTotalCents: number,
  payments: Payment[],
  currency: CurrencyCode,
): PaymentOutcome {
  const remaining = calculateRemainingCents(orderTotalCents, payments, currency);
  const unconfirmedElectronic = payments.some(
    (payment) => isElectronicPayment(payment.method) && !isRecognized(payment.status),
  );

  if (remaining > 0 || unconfirmedElectronic || payments.length === 0) {
    return "EN_ATTENTE";
  }

  const refunded = payments.every((payment) => payment.status === "REMBOURSEE");
  if (refunded) {
    return "REMBOURSE";
  }

  const onlyCashDesk = payments.every(
    (payment) => isRecognized(payment.status) && payment.status === "CONFIRME_CAISSE",
  );
  if (onlyCashDesk) {
    return "CONFIRME_CAISSE";
  }

  const providerConfirmed = payments.some((payment) => payment.status === "CONFIRME_PROVIDER");
  return providerConfirmed && payments.every((payment) => isRecognized(payment.status))
    ? "CONFIRME_PROVIDER"
    : "EN_ATTENTE";
}

export function createPaymentCorrection({
  id,
  payment,
  kind,
  amountCents,
  reason,
  author,
  createdAt,
}: {
  id: string;
  payment: Payment;
  kind: CorrectionKind;
  amountCents: number;
  reason: string;
  author: string;
  createdAt: string;
}): PaymentCorrection {
  assertXofAmount(amountCents, payment.currency, "Montant de la correction");
  if (amountCents <= 0) {
    throw new Error("La correction doit être supérieure à zéro.");
  }
  if (amountCents > payment.amountCents) {
    throw new Error("La correction ne peut pas dépasser le paiement d'origine.");
  }
  if (reason.trim().length === 0) {
    throw new Error("Indiquez le motif de la correction.");
  }
  if (author.trim().length === 0) {
    throw new Error("Indiquez l'auteur de la correction.");
  }

  return {
    id,
    paymentId: payment.id,
    kind,
    amountCents,
    currency: payment.currency,
    reason: reason.trim(),
    author: author.trim(),
    createdAt,
  };
}

export function calculateCorrectedCents(payment: Payment, corrections: PaymentCorrection[]): number {
  return corrections
    .filter((correction) => correction.paymentId === payment.id)
    .reduce((total, correction) => total + correction.amountCents, 0);
}

export type RegisterTotals = {
  orderCount: number;
  totalCents: number;
  coveredCents: number;
  pendingCents: number;
  remainingCents: number;
  settledOrders: number;
  partialOrders: number;
  unpaidOrders: number;
  anomalies: number;
};

/**
 * Agrège les commandes affichées à la caisse : montants entiers, paiements
 * reconnus seulement, en attente séparés, et commandes en anomalie comptées
 * sans faire échouer toute la page.
 */
export function registerTotals(
  entries: readonly { totalCents: number; payments: readonly Payment[] }[],
): RegisterTotals {
  let totalCents = 0;
  let coveredCents = 0;
  let pendingCents = 0;
  let remainingCents = 0;
  let settledOrders = 0;
  let partialOrders = 0;
  let unpaidOrders = 0;
  let anomalies = 0;

  for (const entry of entries) {
    assertXofAmount(entry.totalCents, "XOF", "Total commande");
    const covered = entry.payments.reduce(
      (sum, payment) => {
        assertXofAmount(payment.amountCents, payment.currency, "Montant du paiement");
        return isRecognized(payment.status) ? sum + payment.amountCents : sum;
      },
      0,
    );
    const pending = entry.payments.reduce(
      (sum, payment) => (payment.status === "EN_ATTENTE" ? sum + payment.amountCents : sum),
      0,
    );

    totalCents += entry.totalCents;
    coveredCents += covered;
    pendingCents += pending;

    if (covered > entry.totalCents) {
      anomalies += 1;
    } else {
      remainingCents += entry.totalCents - covered;
    }

    if (covered >= entry.totalCents) {
      settledOrders += 1;
    } else if (covered > 0) {
      partialOrders += 1;
    } else {
      unpaidOrders += 1;
    }
  }

  return {
    orderCount: entries.length,
    totalCents,
    coveredCents,
    pendingCents,
    remainingCents,
    settledOrders,
    partialOrders,
    unpaidOrders,
    anomalies,
  };
}
