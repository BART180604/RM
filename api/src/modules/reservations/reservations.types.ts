export const RESERVATION_STATES = [
  'PENDING',
  'CONFIRMED',
  'LATE',
  'SEATED',
  'CANCELLED',
  'NO_SHOW'
] as const

export const ACTIVE_RESERVATION_STATES = [
  'PENDING',
  'CONFIRMED',
  'LATE',
  'SEATED'
] as const

export const TERMINAL_RESERVATION_STATES = ['SEATED', 'CANCELLED', 'NO_SHOW'] as const

export const TABLE_STATES = ['FREE', 'OCCUPIED', 'RESERVED'] as const

export type ReservationState = (typeof RESERVATION_STATES)[number]
export type TerminalReservationState = (typeof TERMINAL_RESERVATION_STATES)[number]
export type TableState = (typeof TABLE_STATES)[number]

export const DEFAULT_RESERVATION_DURATION_MINUTES = 90
export const MIN_RESERVATION_DURATION_MINUTES = 30
export const MAX_RESERVATION_DURATION_MINUTES = 300
export const RESERVATION_DURATION_STEP_MINUTES = 15
export const MAX_COVERS = 40
export const LATE_GRACE_MINUTES = 15
export const PAST_TOLERANCE_MINUTES = 5

export interface CreateReservationInput {
  customerId?: string
  clientName: string
  phone: string
  reservedAt: string
  durationMinutes?: number
  covers: number
  zoneId?: string
  preferences?: string
  notes?: string
  idempotencyKey: string
}

export interface ReservationContext {
  tenantId: string
  establishmentId: string
  userId: string
}

/** Prise de réservation sans compte (site public) : aucun utilisateur auteur. */
export interface ReservationIntakeContext {
  tenantId: string
  establishmentId: string
  userId: string | null
}

export interface ReservationDraft {
  tenantId: string
  establishmentId: string
  customerId: string | null
  clientName: string
  phone: string
  reservedAt: Date
  durationMinutes: number
  covers: number
  state: 'PENDING'
  tableId: string | null
  zoneId: string | null
  preferences: string | null
  notes: string | null
  createdByUserId: string | null
  createdAt: Date
  idempotencyKey: string
}

export interface ReservationRecord {
  id: string
  state: ReservationState
  covers: number
  reservedAt: Date
  durationMinutes: number
  tableId: string | null
}

export interface ReservationTransitionInput {
  toState: ReservationState
  reason?: string
}

export interface ReservationEvent {
  type: 'CONFIRMED' | 'LATE' | 'SEATED' | 'CANCELLED' | 'NO_SHOW'
  detail: string
  actorId: string
  at: Date
}

export interface ReservationTransition {
  reservationId: string
  fromState: ReservationState
  state: ReservationState
  reason: string | null
  tableId: string | null
  actorId: string
  at: Date
  event: ReservationEvent
}

export interface ReservationAssignment {
  reservationId: string
  previousTableId: string | null
  tableId: string
  actorId: string
  at: Date
}

export interface ReservationTotals {
  reservations: number
  covers: number
  confirmed: number
  pending: number
  unassignedTables: number
}

export interface DiningTableRecord {
  id: string
  number: string
  capacity: number
  zoneId: string | null
}

export interface TableSlot {
  reservedAt: Date
  durationMinutes: number
}

export interface CreateZoneInput {
  name: string
}

export interface ZoneDraft {
  tenantId: string
  establishmentId: string
  name: string
  createdByUserId: string
  createdAt: Date
}

export interface ZoneRecord {
  id: string
  name: string
}

export interface CreateTableInput {
  number: string
  capacity: number
  zoneId?: string
}

export interface TableDraft {
  tenantId: string
  establishmentId: string
  zoneId: string | null
  number: string
  capacity: number
  state: 'FREE'
  createdByUserId: string
  createdAt: Date
}

export interface ReservationPersistencePort {
  create(draft: ReservationDraft): Promise<{ id: string }>
  assignTable(
    tenantId: string,
    establishmentId: string,
    reservationId: string,
    assignment: ReservationAssignment
  ): Promise<void>
  transition(
    tenantId: string,
    establishmentId: string,
    reservationId: string,
    transition: ReservationTransition
  ): Promise<void>
  createZone(draft: ZoneDraft): Promise<{ id: string }>
  createTable(draft: TableDraft): Promise<{ id: string }>
}
