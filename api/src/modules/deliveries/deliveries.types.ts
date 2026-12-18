export const DELIVERY_STATES = [
  'TO_ASSIGN',
  'ASSIGNED',
  'EN_ROUTE',
  'DELIVERED',
  'INCIDENT'
] as const

export const DELIVERY_EVENT_TYPES = [
  'PICKED_UP',
  'DEPARTED',
  'DELIVERED',
  'INCIDENT'
] as const

export const DELIVERY_PROOF_TYPES = ['SIGNATURE', 'PHOTO', 'CODE', 'NAME'] as const

export type DeliveryState = (typeof DELIVERY_STATES)[number]
export type DeliveryEventType = (typeof DELIVERY_EVENT_TYPES)[number]
export type DeliveryProofType = (typeof DELIVERY_PROOF_TYPES)[number]

export interface DeliveryProofInput {
  type: DeliveryProofType
  value: string
}

export interface CreateDeliveryInput {
  orderId: string
  destination: string
  phone?: string
  landmarks?: string
  instructions?: string
  windowStart?: string
  windowEnd?: string
  feeCents?: number
  idempotencyKey: string
}

export interface DeliveryContext {
  tenantId: string
  establishmentId: string | null
  userId: string
}

export interface DeliveryDraft {
  tenantId: string
  establishmentId: string
  orderId: string
  state: 'TO_ASSIGN'
  destination: string
  phone: string | null
  landmarks: string | null
  instructions: string | null
  windowStart: Date | null
  windowEnd: Date | null
  feeCents: number
  createdByUserId: string
  createdAt: Date
  idempotencyKey: string
}

export interface DeliveryStateRecord {
  id: string
  orderId: string
  state: DeliveryState
  courierId: string | null
  windowStart: Date | null
  windowEnd: Date | null
}

export interface AssignCourierResult {
  deliveryId: string
  previousCourierId: string | null
  courierId: string
  assignedAt: Date
  assignedByUserId: string
}

export interface DeliveryTransitionInput {
  toState: DeliveryState
  note?: string
  reason?: string
  proof?: DeliveryProofInput
}

export interface DeliveryEventDraft {
  type: DeliveryEventType
  note: string | null
  actorId: string
  createdAt: Date
}

export interface DeliveryTransitionResult {
  state: DeliveryState
  event: DeliveryEventDraft | null
  deliveredAt: Date | null
  proof: DeliveryProofInput | null
}

export interface DeliveryPersistencePort {
  create(draft: DeliveryDraft): Promise<{ id: string }>
  assignCourier(
    tenantId: string,
    establishmentId: string,
    deliveryId: string,
    result: AssignCourierResult
  ): Promise<void>
  appendTransition(
    tenantId: string,
    establishmentId: string,
    deliveryId: string,
    result: DeliveryTransitionResult,
    actorId: string
  ): Promise<void>
}
