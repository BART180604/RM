import { fail } from '../../shared/errors/app-error'
import { normalizePhone, normalizeText } from '../../shared/utils/contact'
import type {
  AssignCourierResult,
  CreateDeliveryInput,
  DeliveryContext,
  DeliveryDraft,
  DeliveryEventType,
  DeliveryProofInput,
  DeliveryState,
  DeliveryStateRecord,
  DeliveryTransitionInput,
  DeliveryTransitionResult
} from './deliveries.types'
import { DELIVERY_PROOF_TYPES, DELIVERY_STATES } from './deliveries.types'

const ALLOWED_TRANSITIONS: Record<DeliveryState, readonly DeliveryState[]> = {
  TO_ASSIGN: ['ASSIGNED'],
  ASSIGNED: ['EN_ROUTE', 'INCIDENT'],
  EN_ROUTE: ['DELIVERED', 'INCIDENT'],
  DELIVERED: [],
  INCIDENT: ['ASSIGNED', 'EN_ROUTE']
}

const EVENT_FOR_TRANSITION: Partial<Record<DeliveryState, DeliveryEventType>> = {
  EN_ROUTE: 'DEPARTED',
  DELIVERED: 'DELIVERED',
  INCIDENT: 'INCIDENT'
}

function assertNonNegativeInteger(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw fail.validation(`${label} invalide`)
  }
}

function assertReason(value: string | undefined, label: string): string {
  const reason = normalizeText(value)
  if (reason === null || reason.length < 3) {
    throw fail.validation(`${label} : motif obligatoire (3 caractères minimum)`)
  }
  return reason
}

function parseInstant(value: string | undefined, label: string): Date | null {
  if (value === undefined) {
    return null
  }
  const date = new Date(value.length === 10 ? `${value}T00:00:00.000Z` : value)
  if (Number.isNaN(date.getTime())) {
    throw fail.validation(`${label} invalide`)
  }
  if (value.length === 10 && date.toISOString().slice(0, 10) !== value) {
    throw fail.validation(`${label} invalide`)
  }
  return date
}

function assertWindow(windowStart: Date | null, windowEnd: Date | null): void {
  if ((windowStart === null) !== (windowEnd === null)) {
    throw fail.validation('La fenêtre de livraison doit avoir un début et une fin')
  }
  if (windowStart !== null && windowEnd !== null && windowStart.getTime() >= windowEnd.getTime()) {
    throw fail.validation('La fin de fenêtre doit suivre le début')
  }
}

function normalizeProof(proof: DeliveryProofInput): DeliveryProofInput {
  if (!DELIVERY_PROOF_TYPES.includes(proof.type)) {
    throw fail.validation('Type de preuve de livraison inconnu')
  }
  const value = proof.value.trim()
  if (value.length < 2 || value.length > 500) {
    throw fail.validation('Preuve de livraison invalide')
  }
  return { type: proof.type, value }
}

export function buildDeliveryDraft(
  input: CreateDeliveryInput,
  context: DeliveryContext,
  now = new Date()
): DeliveryDraft {
  if (context.establishmentId === null) {
    throw fail.validation('Établissement requis pour la livraison')
  }
  const destination = normalizeText(input.destination)
  if (destination === null || destination.length < 3) {
    throw fail.validation('Destination de livraison requise')
  }
  assertNonNegativeInteger(input.feeCents ?? 0, 'Frais de livraison')

  const windowStart = parseInstant(input.windowStart, 'Début de fenêtre')
  const windowEnd = parseInstant(input.windowEnd, 'Fin de fenêtre')
  assertWindow(windowStart, windowEnd)

  return {
    tenantId: context.tenantId,
    establishmentId: context.establishmentId,
    orderId: input.orderId,
    state: 'TO_ASSIGN',
    destination,
    phone: input.phone === undefined ? null : normalizePhone(input.phone),
    landmarks: normalizeText(input.landmarks),
    instructions: normalizeText(input.instructions),
    windowStart,
    windowEnd,
    feeCents: input.feeCents ?? 0,
    createdByUserId: context.userId,
    createdAt: now,
    idempotencyKey: input.idempotencyKey
  }
}

export function assignCourier(
  delivery: DeliveryStateRecord,
  courierId: string,
  actorId: string,
  now = new Date()
): AssignCourierResult {
  if (delivery.state !== 'TO_ASSIGN' && delivery.state !== 'ASSIGNED' && delivery.state !== 'INCIDENT') {
    throw fail.transition('Un coursier ne peut plus être affecté à cette livraison')
  }
  if (delivery.courierId === courierId) {
    throw fail.conflict('Ce coursier est déjà affecté à la livraison')
  }
  return {
    deliveryId: delivery.id,
    previousCourierId: delivery.courierId,
    courierId,
    assignedAt: now,
    assignedByUserId: actorId
  }
}

export function transitionDelivery(
  delivery: DeliveryStateRecord,
  input: DeliveryTransitionInput,
  actorId: string,
  now = new Date()
): DeliveryTransitionResult {
  if (!DELIVERY_STATES.includes(input.toState)) {
    throw fail.validation('État de livraison cible inconnu')
  }
  if (!ALLOWED_TRANSITIONS[delivery.state].includes(input.toState)) {
    throw fail.transition('Transition de livraison refusée')
  }
  if (input.toState === 'ASSIGNED' && delivery.courierId === null) {
    throw fail.validation('Un coursier doit être affecté avant de passer la livraison en affectée')
  }

  let note = normalizeText(input.note)
  if (input.toState === 'INCIDENT') {
    note = assertReason(input.reason ?? input.note, 'Incident de livraison')
  } else if (note !== null && note.length < 3) {
    throw fail.validation('Note de livraison trop courte')
  }

  let proof: DeliveryProofInput | null = null
  if (input.toState === 'DELIVERED') {
    if (input.proof === undefined) {
      throw fail.validation('Une livraison déclarée remise exige une preuve')
    }
    proof = normalizeProof(input.proof)
  }

  const eventType = EVENT_FOR_TRANSITION[input.toState]
  return {
    state: input.toState,
    event:
      eventType === undefined
        ? null
        : { type: eventType, note, actorId, createdAt: now },
    deliveredAt: input.toState === 'DELIVERED' ? now : null,
    proof
  }
}
