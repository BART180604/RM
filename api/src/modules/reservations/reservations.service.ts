import { fail } from '../../shared/errors/app-error'
import { normalizePhone, normalizeSearchText, normalizeText } from '../../shared/utils/contact'
import type {
  CreateReservationInput,
  CreateTableInput,
  CreateZoneInput,
  DiningTableRecord,
  ReservationAssignment,
  ReservationContext,
  ReservationDraft,
  ReservationIntakeContext,
  ReservationEvent,
  ReservationRecord,
  ReservationState,
  ReservationTotals,
  ReservationTransition,
  ReservationTransitionInput,
  TableDraft,
  TableSlot,
  ZoneDraft,
  ZoneRecord
} from './reservations.types'
import {
  ACTIVE_RESERVATION_STATES,
  DEFAULT_RESERVATION_DURATION_MINUTES,
  LATE_GRACE_MINUTES,
  MAX_COVERS,
  MAX_RESERVATION_DURATION_MINUTES,
  MIN_RESERVATION_DURATION_MINUTES,
  PAST_TOLERANCE_MINUTES,
  RESERVATION_DURATION_STEP_MINUTES,
  TERMINAL_RESERVATION_STATES
} from './reservations.types'

const ALLOWED_TRANSITIONS: Record<ReservationState, readonly ReservationState[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['LATE', 'SEATED', 'CANCELLED', 'NO_SHOW'],
  LATE: ['SEATED', 'CANCELLED', 'NO_SHOW'],
  SEATED: [],
  CANCELLED: [],
  NO_SHOW: []
}

const EVENT_TYPES: Record<Exclude<ReservationState, 'PENDING'>, ReservationEvent['type']> = {
  CONFIRMED: 'CONFIRMED',
  LATE: 'LATE',
  SEATED: 'SEATED',
  CANCELLED: 'CANCELLED',
  NO_SHOW: 'NO_SHOW'
}

export function isActiveReservation(state: ReservationState): boolean {
  return (ACTIVE_RESERVATION_STATES as readonly ReservationState[]).includes(state)
}

export function isTerminalReservation(state: ReservationState): boolean {
  return (TERMINAL_RESERVATION_STATES as readonly ReservationState[]).includes(state)
}

function toDate(value: string, label: string): Date {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    throw fail.validation(`${label} invalide`)
  }
  return date
}

function assertReason(value: string | undefined, label: string): string {
  const reason = normalizeText(value)
  if (reason === null || reason.length < 3) {
    throw fail.validation(`${label} : motif obligatoire (3 caractères minimum)`)
  }
  return reason
}

function assertDuration(value: number): number {
  if (
    !Number.isSafeInteger(value) ||
    value < MIN_RESERVATION_DURATION_MINUTES ||
    value > MAX_RESERVATION_DURATION_MINUTES ||
    value % RESERVATION_DURATION_STEP_MINUTES !== 0
  ) {
    throw fail.validation(
      `Durée invalide : entre ${MIN_RESERVATION_DURATION_MINUTES} et ${MAX_RESERVATION_DURATION_MINUTES} minutes, par tranches de ${RESERVATION_DURATION_STEP_MINUTES}`
    )
  }
  return value
}

function assertCovers(value: number): number {
  if (!Number.isSafeInteger(value) || value < 1 || value > MAX_COVERS) {
    throw fail.validation(`Nombre de couverts invalide (1 à ${MAX_COVERS})`)
  }
  return value
}

export function buildReservationDraft(
  input: CreateReservationInput,
  context: ReservationIntakeContext,
  now = new Date()
): ReservationDraft {
  const clientName = normalizeText(input.clientName)
  if (clientName === null || clientName.length < 2) {
    throw fail.validation('Nom du client requis (2 caractères minimum)')
  }
  const reservedAt = toDate(input.reservedAt, 'Date de réservation')
  if (reservedAt.getTime() < now.getTime() - PAST_TOLERANCE_MINUTES * 60_000) {
    throw fail.validation('Choisissez une heure à venir')
  }

  return {
    tenantId: context.tenantId,
    establishmentId: context.establishmentId,
    customerId: input.customerId ?? null,
    clientName,
    phone: normalizePhone(input.phone),
    reservedAt,
    durationMinutes: assertDuration(
      input.durationMinutes ?? DEFAULT_RESERVATION_DURATION_MINUTES
    ),
    covers: assertCovers(input.covers),
    state: 'PENDING',
    tableId: null,
    zoneId: input.zoneId ?? null,
    preferences: normalizeText(input.preferences),
    notes: normalizeText(input.notes),
    createdByUserId: context.userId,
    createdAt: now,
    idempotencyKey: input.idempotencyKey
  }
}

export function overlaps(left: TableSlot, right: TableSlot): boolean {
  const leftStart = left.reservedAt.getTime()
  const leftEnd = leftStart + left.durationMinutes * 60_000
  const rightStart = right.reservedAt.getTime()
  const rightEnd = rightStart + right.durationMinutes * 60_000
  return leftStart < rightEnd && rightStart < leftEnd
}

export function tableHasConflict(
  candidate: TableSlot & { tableId: string | null },
  existing: readonly ReservationRecord[],
  excludeId?: string
): boolean {
  if (candidate.tableId === null) {
    return false
  }
  return existing.some(
    (reservation) =>
      reservation.id !== excludeId &&
      reservation.tableId === candidate.tableId &&
      isActiveReservation(reservation.state) &&
      overlaps(candidate, reservation)
  )
}

export function assertTableCapacity(table: DiningTableRecord, covers: number): void {
  if (!Number.isSafeInteger(table.capacity) || table.capacity < 1) {
    throw fail.validation('Capacité de table invalide')
  }
  if (covers > table.capacity) {
    throw fail.validation(
      `La table ${table.number} accueille au maximum ${table.capacity} couverts`
    )
  }
}

export function availableTables(
  tables: readonly DiningTableRecord[],
  existing: readonly ReservationRecord[],
  slot: TableSlot,
  covers: number,
  excludeId?: string
): DiningTableRecord[] {
  return tables.filter(
    (table) =>
      table.capacity >= covers &&
      !tableHasConflict({ tableId: table.id, ...slot }, existing, excludeId)
  )
}

function tableById(
  tables: readonly DiningTableRecord[],
  tableId: string | null
): DiningTableRecord | null {
  if (tableId === null) {
    return null
  }
  return tables.find((table) => table.id === tableId) ?? null
}

export function assignTable(
  record: ReservationRecord,
  tableId: string,
  tables: readonly DiningTableRecord[],
  existing: readonly ReservationRecord[],
  actorId: string,
  now = new Date()
): ReservationAssignment {
  if (isTerminalReservation(record.state)) {
    throw fail.transition('Une réservation terminée ne change plus de table')
  }
  const table = tableById(tables, tableId)
  if (!table) {
    throw fail.validation('Cette table n existe pas')
  }
  if (record.tableId === tableId) {
    throw fail.conflict('Cette table est déjà attribuée à la réservation')
  }
  assertTableCapacity(table, record.covers)
  if (
    tableHasConflict(
      {
        tableId,
        reservedAt: record.reservedAt,
        durationMinutes: record.durationMinutes
      },
      existing,
      record.id
    )
  ) {
    throw fail.conflict('Cette table est déjà réservée sur ce créneau')
  }
  return {
    reservationId: record.id,
    previousTableId: record.tableId,
    tableId,
    actorId,
    at: now
  }
}

function assertSeatable(
  record: ReservationRecord,
  tables: readonly DiningTableRecord[],
  existing: readonly ReservationRecord[]
): DiningTableRecord {
  const table = tableById(tables, record.tableId)
  if (table === null) {
    throw fail.validation('Attribuez une table avant d installer les clients')
  }
  assertTableCapacity(table, record.covers)
  if (
    tableHasConflict(
      {
        tableId: table.id,
        reservedAt: record.reservedAt,
        durationMinutes: record.durationMinutes
      },
      existing,
      record.id
    )
  ) {
    throw fail.conflict('Cette table est déjà réservée sur ce créneau')
  }
  return table
}

export function transitionReservation(
  record: ReservationRecord,
  input: ReservationTransitionInput,
  tables: readonly DiningTableRecord[],
  existing: readonly ReservationRecord[],
  actorId: string,
  now = new Date()
): ReservationTransition {
  const target = input.toState
  if (!ALLOWED_TRANSITIONS[record.state].includes(target)) {
    throw fail.transition(
      `Transition refusée : ${record.state} ne peut pas devenir ${target}`
    )
  }

  let reason: string | null = null
  if (target === 'CANCELLED' || target === 'NO_SHOW') {
    reason = assertReason(input.reason, target === 'CANCELLED' ? 'Annulation' : 'Absence')
  } else {
    reason = normalizeText(input.reason)
  }

  let detail: string
  if (target === 'LATE') {
    if (now.getTime() < record.reservedAt.getTime() + LATE_GRACE_MINUTES * 60_000) {
      throw fail.validation(
        `Le retard ne peut être déclaré qu après l heure prévue (+ ${LATE_GRACE_MINUTES} min)`
      )
    }
    detail = 'Client en retard, table conservée sous réserve de disponibilité.'
  } else if (target === 'SEATED') {
    const table = assertSeatable(record, tables, existing)
    detail = `Clients installés à la table ${table.number} (${record.covers} couverts).`
  } else if (target === 'CONFIRMED') {
    detail = 'Demande confirmée par l équipe.'
  } else {
    detail = reason ?? ''
  }

  const eventType = EVENT_TYPES[target as Exclude<ReservationState, 'PENDING'>]
  const eventDetail =
    target === 'CANCELLED' || target === 'NO_SHOW' || reason === null
      ? detail
      : `${detail} Motif : ${reason}.`

  return {
    reservationId: record.id,
    fromState: record.state,
    state: target,
    reason,
    tableId: record.tableId,
    actorId,
    at: now,
    event: {
      type: eventType,
      detail: eventDetail,
      actorId,
      at: now
    }
  }
}

export function reservationTotals(records: readonly ReservationRecord[]): ReservationTotals {
  const active = records.filter((record) => isActiveReservation(record.state))
  return {
    reservations: active.length,
    covers: active.reduce((total, record) => total + assertCovers(record.covers), 0),
    confirmed: active.filter((record) => record.state !== 'PENDING').length,
    pending: active.filter((record) => record.state === 'PENDING').length,
    unassignedTables: active.filter((record) => record.tableId === null).length
  }
}

export function buildZoneDraft(
  input: CreateZoneInput,
  context: ReservationContext,
  existingZones: readonly ZoneRecord[],
  now = new Date()
): ZoneDraft {
  const name = normalizeText(input.name)
  if (name === null || name.length < 2) {
    throw fail.validation('Nom de zone requis (2 caractères minimum)')
  }
  const normalized = normalizeSearchText(name)
  if (existingZones.some((zone) => normalizeSearchText(zone.name) === normalized)) {
    throw fail.conflict('Une zone porte déjà ce nom')
  }
  return {
    tenantId: context.tenantId,
    establishmentId: context.establishmentId,
    name,
    createdByUserId: context.userId,
    createdAt: now
  }
}

export function buildTableDraft(
  input: CreateTableInput,
  context: ReservationContext,
  existingTables: readonly DiningTableRecord[],
  zones: readonly ZoneRecord[],
  now = new Date()
): TableDraft {
  const number = normalizeText(input.number)
  if (number === null || number.length > 10) {
    throw fail.validation('Numéro de table requis (10 caractères maximum)')
  }
  if (!Number.isSafeInteger(input.capacity) || input.capacity < 1 || input.capacity > MAX_COVERS) {
    throw fail.validation(`Capacité invalide (1 à ${MAX_COVERS})`)
  }
  const normalized = normalizeSearchText(number)
  if (existingTables.some((table) => normalizeSearchText(table.number) === normalized)) {
    throw fail.conflict('Une table porte déjà ce numéro')
  }
  const zoneId = input.zoneId ?? null
  if (zoneId !== null && !zones.some((zone) => zone.id === zoneId)) {
    throw fail.validation('Cette zone n existe pas')
  }
  return {
    tenantId: context.tenantId,
    establishmentId: context.establishmentId,
    zoneId,
    number,
    capacity: input.capacity,
    state: 'FREE',
    createdByUserId: context.userId,
    createdAt: now
  }
}
