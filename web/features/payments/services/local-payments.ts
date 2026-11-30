import type { Payment, PaymentCorrection } from "../types/payments.types";

export const paymentsStorageKey = "restaumanager.payment-records.v1";
export const correctionsStorageKey = "restaumanager.payment-corrections.v1";
export const paymentsUpdatedEvent = "restaumanager:payment-records-updated";

function isPayment(value: unknown): value is Payment {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const payment = value as Partial<Payment>;
  return (
    typeof payment.id === "string" &&
    typeof payment.orderId === "string" &&
    typeof payment.idempotencyKey === "string" &&
    typeof payment.amountCents === "number" &&
    payment.currency === "XOF" &&
    typeof payment.status === "string" &&
    Array.isArray(payment.history)
  );
}

function isCorrection(value: unknown): value is PaymentCorrection {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const correction = value as Partial<PaymentCorrection>;
  return (
    typeof correction.id === "string" &&
    typeof correction.paymentId === "string" &&
    typeof correction.amountCents === "number" &&
    typeof correction.reason === "string" &&
    correction.currency === "XOF"
  );
}

export function parsePayments(raw: string | null): Payment[] {
  if (!raw) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isPayment) : [];
  } catch {
    return [];
  }
}

export function parseCorrections(raw: string | null): PaymentCorrection[] {
  if (!raw) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isCorrection) : [];
  } catch {
    return [];
  }
}

export function readPayments(): Payment[] {
  return parsePayments(window.localStorage.getItem(paymentsStorageKey));
}

export function readCorrections(): PaymentCorrection[] {
  return parseCorrections(window.localStorage.getItem(correctionsStorageKey));
}

function notify() {
  window.dispatchEvent(new Event(paymentsUpdatedEvent));
}

export function savePayment(payment: Payment): Payment[] {
  const payments = [payment, ...readPayments().filter((item) => item.id !== payment.id)].slice(0, 40);
  window.localStorage.setItem(paymentsStorageKey, JSON.stringify(payments));
  notify();
  return payments;
}

export function saveCorrection(correction: PaymentCorrection): PaymentCorrection[] {
  const corrections = [correction, ...readCorrections().filter((item) => item.id !== correction.id)].slice(0, 40);
  window.localStorage.setItem(correctionsStorageKey, JSON.stringify(corrections));
  notify();
  return corrections;
}

export function findPayment(id: string): Payment | undefined {
  return readPayments().find((payment) => payment.id === id);
}

export function correctionsForPayment(id: string): PaymentCorrection[] {
  return readCorrections().filter((correction) => correction.paymentId === id);
}
