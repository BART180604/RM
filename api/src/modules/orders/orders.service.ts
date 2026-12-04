import { fail } from '../../shared/errors/app-error'
import { sumMinorUnits, type Currency } from '../../shared/utils/money'
import {
  FULFILMENT_STATES,
  ORDER_STATES,
  PREPARATION_STATES,
  type CreateOrderInput,
  type OrderCreationContext,
  type OrderDraft,
  type OrderLineSnapshot,
  type OrderStateBundle,
  type OrderTransitionResult,
  type PaymentState,
  type TransitionDimension,
  type TransitionInput
} from './orders.types'

const STATE_VALUES: Record<TransitionDimension, readonly string[]> = {
  ORDER: ORDER_STATES,
  PREPARATION: PREPARATION_STATES,
  FULFILMENT: FULFILMENT_STATES
}

const STATE_FIELD = {
  ORDER: 'orderState',
  PREPARATION: 'preparationState',
  FULFILMENT: 'fulfilmentState'
} as const

function assertNonNegativeInteger(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw fail.validation(`${label} invalide`)
  }
}

export function buildOrderDraft(
  input: CreateOrderInput,
  context: OrderCreationContext,
  currency: Currency
): OrderDraft {
  if (context.establishmentId === null) {
    throw fail.validation('Établissement requis pour la commande')
  }
  assertNonNegativeInteger(input.discountCents ?? 0, 'Remise')
  assertNonNegativeInteger(input.taxCents ?? 0, 'Taxe')
  assertNonNegativeInteger(input.tipCents ?? 0, 'Pourboire')

  const lines: OrderLineSnapshot[] = input.lines.map((line) => {
    assertNonNegativeInteger(line.unitPriceCents, 'Prix unitaire')
    assertNonNegativeInteger(line.quantity, 'Quantité')
    const options = line.options.map((option) => ({
      groupNameSnapshot: option.groupName,
      optionNameSnapshot: option.optionName,
      priceDeltaCents: option.priceDeltaCents
    }))
    const optionTotalCents = sumMinorUnits(options.map((option) => option.priceDeltaCents))
    const lineTotalCents = line.unitPriceCents * line.quantity + optionTotalCents * line.quantity
    assertNonNegativeInteger(lineTotalCents, 'Total de ligne')
    return {
      productId: line.productId ?? null,
      productNameSnapshot: line.productNameSnapshot,
      variantNameSnapshot: line.variantNameSnapshot ?? null,
      unitPriceCents: line.unitPriceCents,
      quantity: line.quantity,
      instruction: line.instruction ?? null,
      options,
      lineTotalCents
    }
  })

  const subtotalCents = sumMinorUnits(lines.map((line) => line.lineTotalCents))
  const discountCents = input.discountCents ?? 0
  const taxCents = input.taxCents ?? 0
  const tipCents = input.tipCents ?? 0
  if (discountCents > subtotalCents) {
    throw fail.validation('La remise dépasse le sous-total')
  }
  const totalCents = subtotalCents - discountCents + taxCents + tipCents
  assertNonNegativeInteger(totalCents, 'Total')

  return {
    tenantId: context.tenantId,
    establishmentId: context.establishmentId,
    createdByUserId: context.userId,
    channel: input.channel,
    requestedFor: input.requestedFor ?? null,
    notes: input.notes ?? null,
    currency,
    idempotencyKey: input.idempotencyKey,
    lines,
    subtotalCents,
    discountCents,
    taxCents,
    tipCents,
    totalCents,
    states: {
      orderState: 'DRAFT',
      preparationState: 'TO_PREPARE',
      fulfilmentState: 'TO_HAND_OVER',
      paymentState: 'UNPAID'
    }
  }
}

export function applyTransition(
  current: OrderStateBundle,
  transition: TransitionInput,
  actorId: string,
  now = new Date()
): OrderTransitionResult {
  const allowed = STATE_VALUES[transition.dimension]
  if (!allowed.includes(transition.toState)) {
    throw fail.validation(`État cible invalide pour ${transition.dimension}`)
  }
  const field = STATE_FIELD[transition.dimension]
  const fromState = current[field]
  if (fromState === transition.toState) {
    throw fail.conflict('Transition sans changement d\'état')
  }
  const next = { ...current, [field]: transition.toState } as OrderStateBundle
  return {
    next,
    history: {
      dimension: transition.dimension,
      fromState,
      toState: transition.toState,
      reason: transition.reason,
      actorId,
      createdAt: now
    }
  }
}

export function derivePaymentState(
  confirmedCents: number,
  refundedCents: number,
  totalCents: number
): PaymentState {
  assertNonNegativeInteger(confirmedCents, 'Encaissement confirmé')
  assertNonNegativeInteger(refundedCents, 'Remboursement')
  assertNonNegativeInteger(totalCents, 'Total')
  if (refundedCents > confirmedCents) {
    throw fail.validation('Le remboursement dépasse l\'encaissement confirmé')
  }
  if (totalCents === 0) {
    if (confirmedCents > 0 || refundedCents > 0) {
      throw fail.validation('Montant total incompatible avec les mouvements')
    }
    return 'UNPAID'
  }
  if (refundedCents >= totalCents) {
    return 'REFUNDED'
  }
  if (refundedCents > 0) {
    return 'PARTIALLY_REFUNDED'
  }
  if (confirmedCents >= totalCents) {
    return 'PAID'
  }
  if (confirmedCents > 0) {
    return 'PARTIALLY_PAID'
  }
  return 'UNPAID'
}
