import { fail } from '../../shared/errors/app-error'
import type {
  CashClosure,
  CashContext,
  CashFlowInput,
  CashSessionDraft,
  CashSessionRecord,
  CloseCashSessionInput,
  OpenCashSessionInput
} from './cash.types'

function assertNonNegativeInteger(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw fail.validation(`${label} invalide`)
  }
}

function normalizeReason(value: string | undefined): string | null {
  const trimmed = value?.trim() ?? ''
  return trimmed.length === 0 ? null : trimmed
}

export function buildCashSessionDraft(
  input: OpenCashSessionInput,
  context: CashContext,
  now = new Date()
): CashSessionDraft {
  if (context.establishmentId === null) {
    throw fail.validation('Établissement requis pour la caisse')
  }
  assertNonNegativeInteger(input.openingAmountCents, 'Fond de caisse')

  return {
    tenantId: context.tenantId,
    establishmentId: context.establishmentId,
    openedByUserId: context.userId,
    openingAmountCents: input.openingAmountCents,
    status: 'OPEN',
    openedAt: now
  }
}

export function assertNoOpenSession(sessions: readonly CashSessionRecord[]): void {
  if (sessions.some((session) => session.status === 'OPEN')) {
    throw fail.conflict('Une session de caisse est déjà ouverte pour cet établissement')
  }
}

export function computeExpectedCashCents(input: CashFlowInput): number {
  assertNonNegativeInteger(input.openingAmountCents, 'Fond de caisse')
  assertNonNegativeInteger(input.confirmedCashPaymentsCents, 'Encaissements espèces confirmés')
  assertNonNegativeInteger(input.confirmedCashRefundsCents, 'Remboursements espèces confirmés')
  assertNonNegativeInteger(input.cashExpensesCents, 'Dépenses espèces')

  const expected =
    input.openingAmountCents +
    input.confirmedCashPaymentsCents -
    input.confirmedCashRefundsCents -
    input.cashExpensesCents
  assertNonNegativeInteger(expected, 'Solde théorique de caisse')
  return expected
}

export function closeCashSession(
  session: CashSessionRecord,
  expectedAmountCents: number,
  input: CloseCashSessionInput,
  actorId: string,
  now = new Date()
): CashClosure {
  if (session.status !== 'OPEN') {
    throw fail.transition('La session de caisse est déjà clôturée')
  }
  assertNonNegativeInteger(expectedAmountCents, 'Solde théorique')
  assertNonNegativeInteger(input.countedAmountCents, 'Montant compté')

  const varianceCents = input.countedAmountCents - expectedAmountCents
  const reason = normalizeReason(input.reason)
  if (varianceCents !== 0 && (reason === null || reason.length < 3)) {
    throw fail.validation('Un écart de caisse exige un motif (3 caractères minimum)')
  }
  if (reason !== null && reason.length < 3) {
    throw fail.validation('Motif de clôture trop court')
  }

  return {
    expectedAmountCents,
    countedAmountCents: input.countedAmountCents,
    varianceCents,
    varianceReason: reason,
    status: 'CLOSED',
    closedAt: now,
    closedByUserId: actorId
  }
}
