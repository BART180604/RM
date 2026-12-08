import { fail } from '../../shared/errors/app-error'
import type {
  PaymentCancellation,
  PaymentConfirmation,
  PaymentConfirmationInput,
  PaymentContext,
  PaymentDraft,
  PaymentStateRecord,
  RecordPaymentInput,
  RefundConfirmation,
  RefundDraft,
  RefundInput,
  RefundStateRecord
} from './payments.types'

function assertNonNegativeInteger(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw fail.validation(`${label} invalide`)
  }
}

function assertPositiveInteger(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw fail.validation(`${label} invalide`)
  }
}

function normalizeReference(value: string | undefined | null): string | null {
  const trimmed = value?.trim() ?? ''
  return trimmed.length === 0 ? null : trimmed
}

function isElectronic(method: PaymentStateRecord['method']): boolean {
  return method !== 'CASH'
}

function assertReason(value: string, label: string): string {
  const reason = value.trim()
  if (reason.length < 3) {
    throw fail.validation(`${label} : motif obligatoire (3 caractères minimum)`)
  }
  return reason
}

export function buildPaymentDraft(
  input: RecordPaymentInput,
  context: PaymentContext,
  now = new Date()
): PaymentDraft {
  if (context.establishmentId === null) {
    throw fail.validation('Établissement requis pour le paiement')
  }
  assertPositiveInteger(input.amountCents, 'Montant du paiement')
  const providerReference = normalizeReference(input.providerReference)
  if (input.method === 'CASH' && providerReference !== null) {
    throw fail.validation('Un paiement en espèces ne porte pas de référence prestataire')
  }
  if (providerReference !== null && providerReference.length < 3) {
    throw fail.validation('Référence prestataire trop courte')
  }

  return {
    tenantId: context.tenantId,
    establishmentId: context.establishmentId,
    orderId: input.orderId,
    cashSessionId: null,
    method: input.method,
    amountCents: input.amountCents,
    status: 'PENDING',
    providerReference,
    confirmedAt: null,
    createdByUserId: context.userId,
    createdAt: now,
    idempotencyKey: input.idempotencyKey
  }
}

export function assertPaymentAllocation(
  orderTotalCents: number,
  confirmedCents: number,
  newAmountCents: number
): void {
  assertNonNegativeInteger(orderTotalCents, 'Total de commande')
  assertNonNegativeInteger(confirmedCents, 'Encaissements confirmés')
  assertPositiveInteger(newAmountCents, 'Montant du paiement')
  if (confirmedCents + newAmountCents > orderTotalCents) {
    throw fail.validation('Les paiements dépassent le total dû')
  }
}

export function remainingDueCents(orderTotalCents: number, confirmedCents: number): number {
  assertNonNegativeInteger(orderTotalCents, 'Total de commande')
  assertNonNegativeInteger(confirmedCents, 'Encaissements confirmés')
  return Math.max(0, orderTotalCents - confirmedCents)
}

export function confirmPayment(
  payment: PaymentStateRecord,
  input: PaymentConfirmationInput,
  actorId: string,
  now = new Date()
): PaymentConfirmation {
  if (payment.status !== 'PENDING') {
    throw fail.transition('Seul un paiement en attente peut être confirmé')
  }
  const providerReference = normalizeReference(input.providerReference) ?? payment.providerReference
  if (isElectronic(payment.method)) {
    if (!input.providerVerified || providerReference === null) {
      throw fail.paymentNotConfirmed()
    }
  } else if (providerReference !== null) {
    throw fail.validation('Un paiement en espèces ne peut pas invoquer une référence prestataire')
  }

  return {
    status: 'CONFIRMED',
    providerReference,
    confirmedAt: now,
    confirmedByUserId: actorId
  }
}

export function cancelPendingPayment(
  payment: PaymentStateRecord,
  reason: string,
  actorId: string,
  now = new Date()
): PaymentCancellation {
  if (payment.status !== 'PENDING') {
    throw fail.transition('Seul un paiement en attente peut être annulé')
  }
  return {
    status: 'CANCELLED',
    reason: assertReason(reason, 'Annulation de paiement'),
    cancelledAt: now,
    cancelledByUserId: actorId
  }
}

export function buildRefundDraft(
  payment: PaymentStateRecord,
  alreadyReservedCents: number,
  input: RefundInput,
  context: PaymentContext,
  now = new Date()
): RefundDraft {
  if (payment.status !== 'CONFIRMED') {
    throw fail.transition('Un remboursement exige un paiement confirmé')
  }
  assertNonNegativeInteger(alreadyReservedCents, 'Remboursements existants')
  assertPositiveInteger(input.amountCents, 'Montant du remboursement')
  if (input.amountCents + alreadyReservedCents > payment.amountCents) {
    throw fail.validation('Le remboursement dépasse le montant encaissé')
  }

  return {
    tenantId: context.tenantId,
    paymentId: payment.id,
    orderId: payment.orderId,
    amountCents: input.amountCents,
    reason: assertReason(input.reason, 'Remboursement'),
    status: 'PENDING',
    providerReference: null,
    createdByUserId: context.userId,
    createdAt: now,
    idempotencyKey: input.idempotencyKey
  }
}

export function confirmRefund(
  refund: RefundStateRecord,
  payment: PaymentStateRecord,
  input: PaymentConfirmationInput,
  actorId: string,
  now = new Date()
): RefundConfirmation {
  if (refund.paymentId !== payment.id) {
    throw fail.validation('Le remboursement ne correspond pas à ce paiement')
  }
  if (refund.status !== 'PENDING') {
    throw fail.transition('Seul un remboursement en attente peut être confirmé')
  }
  const providerReference = normalizeReference(input.providerReference) ?? refund.providerReference
  if (isElectronic(payment.method)) {
    if (!input.providerVerified || providerReference === null) {
      throw fail.paymentNotConfirmed()
    }
  } else if (providerReference !== null) {
    throw fail.validation('Un remboursement en espèces ne peut pas invoquer une référence prestataire')
  }

  return {
    status: 'CONFIRMED',
    providerReference,
    confirmedAt: now,
    confirmedByUserId: actorId
  }
}
