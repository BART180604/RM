import assert from 'node:assert/strict'
import test from 'node:test'
import { parseOrThrow } from '../src/shared/validation/schemas'
import {
  createReservationSchema,
  createTableSchema,
  reservationTransitionSchema
} from '../src/modules/reservations/reservations.schema'
import {
  assignTable,
  availableTables,
  buildReservationDraft,
  buildTableDraft,
  buildZoneDraft,
  overlaps,
  reservationTotals,
  tableHasConflict,
  transitionReservation
} from '../src/modules/reservations/reservations.service'
import type {
  DiningTableRecord,
  ReservationContext,
  ReservationRecord
} from '../src/modules/reservations/reservations.types'

const TENANT_ID = '11111111-1111-4111-8111-111111111111'
const ESTABLISHMENT_ID = '22222222-2222-4222-8222-222222222222'
const USER_ID = '33333333-3333-4333-8333-333333333333'
const RESERVATION_ID = '44444444-4444-4444-8444-444444444444'
const OTHER_RESERVATION_ID = '55555555-5555-4555-8555-555555555555'
const TABLE_ID = '66666666-6666-4666-8666-666666666666'
const OTHER_TABLE_ID = '77777777-7777-4777-8777-777777777777'
const SMALL_TABLE_ID = '88888888-8888-4888-8888-888888888888'
const ZONE_ID = '99999999-9999-4999-8999-999999999999'
const NOW = new Date('2026-12-08T12:00:00.000Z')
const SLOT = new Date('2026-12-08T19:00:00.000Z')

const CONTEXT: ReservationContext = {
  tenantId: TENANT_ID,
  establishmentId: ESTABLISHMENT_ID,
  userId: USER_ID
}

function reservationInput(overrides: Record<string, unknown> = {}) {
  return parseOrThrow(createReservationSchema, {
    clientName: '  Awa Houngbo ',
    phone: '+229 01 02 03 04',
    reservedAt: '2026-12-08T19:00:00.000Z',
    covers: 4,
    idempotencyKey: 'reservation-2026-0001',
    ...overrides
  })
}

function reservationRecord(overrides: Partial<ReservationRecord> = {}): ReservationRecord {
  return {
    id: RESERVATION_ID,
    state: 'CONFIRMED',
    covers: 4,
    reservedAt: SLOT,
    durationMinutes: 90,
    tableId: TABLE_ID,
    ...overrides
  }
}

function tableRecord(overrides: Partial<DiningTableRecord> = {}): DiningTableRecord {
  return {
    id: TABLE_ID,
    number: 'T1',
    capacity: 4,
    zoneId: null,
    ...overrides
  }
}

const TABLES = [
  tableRecord(),
  tableRecord({ id: OTHER_TABLE_ID, number: 'T2', capacity: 6 }),
  tableRecord({ id: SMALL_TABLE_ID, number: 'T3', capacity: 2 })
]

test('une réservation démarre en attente, sans table, avec un téléphone normalisé', () => {
  const draft = buildReservationDraft(reservationInput(), CONTEXT, NOW)
  assert.equal(draft.clientName, 'Awa Houngbo')
  assert.equal(draft.phone, '22901020304')
  assert.equal(draft.state, 'PENDING')
  assert.equal(draft.tableId, null)
  assert.equal(draft.durationMinutes, 90)
  assert.equal(draft.covers, 4)
  assert.equal(draft.reservedAt.getTime(), SLOT.getTime())
  assert.equal(draft.createdByUserId, USER_ID)
  assert.equal(draft.establishmentId, ESTABLISHMENT_ID)
})

test('une réservation ne peut pas être créée avec une table dans le corps', () => {
  assert.throws(
    () => reservationInput({ tableId: TABLE_ID }),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
  assert.throws(
    () => reservationInput({ tenantId: TENANT_ID }),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('une réservation passée ou sans heure est refusée', () => {
  const past = reservationInput({ reservedAt: '2026-12-08T08:00:00.000Z' })
  assert.throws(
    () => buildReservationDraft(past, CONTEXT, NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
  assert.throws(
    () => reservationInput({ reservedAt: '2026-12-08' }),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('une durée hors bornes ou hors tranches de 15 minutes est refusée', () => {
  for (const durationMinutes of [15, 315, 95]) {
    assert.throws(
      () => buildReservationDraft(reservationInput({ durationMinutes }), CONTEXT, NOW),
      (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
    )
  }
  const valid = buildReservationDraft(reservationInput({ durationMinutes: 45 }), CONTEXT, NOW)
  assert.equal(valid.durationMinutes, 45)
})

test('un nombre de couverts nul ou excessif est refusé par le schéma', () => {
  for (const covers of [0, 41, 2.5]) {
    assert.throws(
      () => reservationInput({ covers }),
      (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
    )
  }
})

test('deux créneaux se chevauchent sauf s ils se touchent', () => {
  const base = { reservedAt: SLOT, durationMinutes: 90 }
  assert.equal(
    overlaps(base, { reservedAt: new Date('2026-12-08T20:00:00.000Z'), durationMinutes: 60 }),
    true
  )
  assert.equal(
    overlaps(base, { reservedAt: new Date('2026-12-08T20:30:00.000Z'), durationMinutes: 60 }),
    false
  )
  assert.equal(
    overlaps(base, { reservedAt: new Date('2026-12-08T18:00:00.000Z'), durationMinutes: 60 }),
    false
  )
  assert.equal(
    overlaps(base, { reservedAt: new Date('2026-12-08T18:30:00.000Z'), durationMinutes: 60 }),
    true
  )
})

test('un conflit de table ignore les réservations annulées et les autres tables', () => {
  const slot = { reservedAt: SLOT, durationMinutes: 90 }
  const active = reservationRecord({ id: OTHER_RESERVATION_ID })
  assert.equal(tableHasConflict({ tableId: TABLE_ID, ...slot }, [active]), true)
  assert.equal(
    tableHasConflict(
      { tableId: TABLE_ID, ...slot },
      [reservationRecord({ id: OTHER_RESERVATION_ID, state: 'CANCELLED' })]
    ),
    false
  )
  assert.equal(
    tableHasConflict(
      { tableId: TABLE_ID, ...slot },
      [reservationRecord({ id: OTHER_RESERVATION_ID, tableId: OTHER_TABLE_ID })]
    ),
    false
  )
  assert.equal(tableHasConflict({ tableId: TABLE_ID, ...slot }, [active], OTHER_RESERVATION_ID), false)
  assert.equal(tableHasConflict({ tableId: null, ...slot }, [active]), false)
})

test('les tables disponibles respectent la capacité et le créneau', () => {
  const slot = { reservedAt: SLOT, durationMinutes: 90 }
  const available = availableTables(TABLES, [reservationRecord({ id: OTHER_RESERVATION_ID })], slot, 4)
  assert.deepEqual(available.map((table) => table.number), ['T2'])
  assert.equal(availableTables(TABLES, [], slot, 6).length, 1)
  assert.equal(availableTables(TABLES, [], slot, 1).length, 3)
})

test('une table peut être attribuée puis remplacée avec traçabilité', () => {
  const assignment = assignTable(
    reservationRecord({ state: 'PENDING', tableId: null }),
    TABLE_ID,
    TABLES,
    [],
    USER_ID,
    NOW
  )
  assert.equal(assignment.previousTableId, null)
  assert.equal(assignment.tableId, TABLE_ID)
  assert.equal(assignment.actorId, USER_ID)

  const replacement = assignTable(
    reservationRecord(),
    OTHER_TABLE_ID,
    TABLES,
    [],
    USER_ID,
    NOW
  )
  assert.equal(replacement.previousTableId, TABLE_ID)
  assert.equal(replacement.tableId, OTHER_TABLE_ID)
})

test('une affectation refuse une table inconnue, trop petite, déjà prise ou identique', () => {
  assert.throws(
    () => assignTable(reservationRecord(), '00000000-0000-4000-8000-000000000000', TABLES, [], USER_ID, NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
  assert.throws(
    () => assignTable(reservationRecord(), SMALL_TABLE_ID, TABLES, [], USER_ID, NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
  assert.throws(
    () =>
      assignTable(reservationRecord(), TABLE_ID, TABLES, [reservationRecord({ id: OTHER_RESERVATION_ID })], USER_ID, NOW),
    (error: unknown) => (error as { code?: string }).code === 'CONFLICT'
  )
  assert.throws(
    () => assignTable(reservationRecord(), TABLE_ID, TABLES, [], USER_ID, NOW),
    (error: unknown) => (error as { code?: string }).code === 'CONFLICT'
  )
})

test('une réservation installée ou annulée ne change plus de table', () => {
  for (const state of ['SEATED', 'CANCELLED', 'NO_SHOW'] as const) {
    assert.throws(
      () => assignTable(reservationRecord({ state }), OTHER_TABLE_ID, TABLES, [], USER_ID, NOW),
      (error: unknown) => (error as { code?: string }).code === 'STATE_TRANSITION_FORBIDDEN'
    )
  }
})

test('une demande peut être confirmée mais pas installée directement', () => {
  const confirmed = transitionReservation(
    reservationRecord({ state: 'PENDING', tableId: null }),
    { toState: 'CONFIRMED' },
    TABLES,
    [],
    USER_ID,
    NOW
  )
  assert.equal(confirmed.fromState, 'PENDING')
  assert.equal(confirmed.state, 'CONFIRMED')
  assert.equal(confirmed.event.type, 'CONFIRMED')

  assert.throws(
    () =>
      transitionReservation(
        reservationRecord({ state: 'PENDING' }),
        { toState: 'SEATED' },
        TABLES,
        [],
        USER_ID,
        NOW
      ),
    (error: unknown) => (error as { code?: string }).code === 'STATE_TRANSITION_FORBIDDEN'
  )
})

test('une annulation ou une absence exige un motif conservé', () => {
  assert.throws(
    () =>
      transitionReservation(reservationRecord(), { toState: 'CANCELLED' }, TABLES, [], USER_ID, NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
  const cancelled = transitionReservation(
    reservationRecord(),
    { toState: 'CANCELLED', reason: 'Client empêché' },
    TABLES,
    [],
    USER_ID,
    NOW
  )
  assert.equal(cancelled.state, 'CANCELLED')
  assert.equal(cancelled.reason, 'Client empêché')
  assert.equal(cancelled.event.type, 'CANCELLED')

  assert.throws(
    () =>
      transitionReservation(reservationRecord(), { toState: 'NO_SHOW' }, TABLES, [], USER_ID, NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('un retard ne se déclare qu après l heure prévue et la marge', () => {
  assert.throws(
    () =>
      transitionReservation(
        reservationRecord(),
        { toState: 'LATE' },
        TABLES,
        [],
        USER_ID,
        new Date('2026-12-08T19:10:00.000Z')
      ),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )

  const late = transitionReservation(
    reservationRecord(),
    { toState: 'LATE' },
    TABLES,
    [],
    USER_ID,
    new Date('2026-12-08T19:20:00.000Z')
  )
  assert.equal(late.state, 'LATE')
  assert.equal(late.event.type, 'LATE')
})

test('installer les clients exige une table libre à capacité suffisante', () => {
  assert.throws(
    () =>
      transitionReservation(
        reservationRecord({ tableId: null }),
        { toState: 'SEATED' },
        TABLES,
        [],
        USER_ID,
        NOW
      ),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )

  assert.throws(
    () =>
      transitionReservation(
        reservationRecord({ tableId: SMALL_TABLE_ID }),
        { toState: 'SEATED' },
        TABLES,
        [],
        USER_ID,
        NOW
      ),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )

  assert.throws(
    () =>
      transitionReservation(
        reservationRecord(),
        { toState: 'SEATED' },
        TABLES,
        [reservationRecord({ id: OTHER_RESERVATION_ID })],
        USER_ID,
        NOW
      ),
    (error: unknown) => (error as { code?: string }).code === 'CONFLICT'
  )

  const seated = transitionReservation(reservationRecord(), { toState: 'SEATED' }, TABLES, [], USER_ID, NOW)
  assert.equal(seated.state, 'SEATED')
  assert.equal(seated.event.type, 'SEATED')
  assert.equal(seated.event.detail.includes('T1'), true)
})

test('une réservation installée est terminale', () => {
  assert.throws(
    () =>
      transitionReservation(reservationRecord({ state: 'SEATED' }), { toState: 'CANCELLED', reason: 'Erreur' }, TABLES, [], USER_ID, NOW),
    (error: unknown) => (error as { code?: string }).code === 'STATE_TRANSITION_FORBIDDEN'
  )
})

test('un état cible inconnu est refusé par le schéma', () => {
  assert.throws(
    () => parseOrThrow(reservationTransitionSchema, { toState: 'COMPLETED' }),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
  assert.throws(
    () => parseOrThrow(reservationTransitionSchema, { toState: 'CONFIRMED', tableId: TABLE_ID }),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('les totaux de service excluent les réservations annulées ou absentes', () => {
  const totals = reservationTotals([
    reservationRecord({ state: 'PENDING', covers: 2, tableId: null }),
    reservationRecord({ state: 'CONFIRMED', covers: 4 }),
    reservationRecord({ state: 'SEATED', covers: 3 }),
    reservationRecord({ state: 'CANCELLED', covers: 6 }),
    reservationRecord({ state: 'NO_SHOW', covers: 2 })
  ])
  assert.deepEqual(totals, {
    reservations: 3,
    covers: 9,
    confirmed: 2,
    pending: 1,
    unassignedTables: 1
  })
})

test('une zone normalise son nom et refuse un doublon sans accents', () => {
  const draft = buildZoneDraft({ name: '  Terrasse ' }, CONTEXT, [], NOW)
  assert.equal(draft.name, 'Terrasse')

  assert.throws(
    () => buildZoneDraft({ name: 'Terrassé' }, CONTEXT, [{ id: ZONE_ID, name: 'terrasse' }], NOW),
    (error: unknown) => (error as { code?: string }).code === 'CONFLICT'
  )
})

test('une table exige un numéro unique, une capacité bornée et une zone existante', () => {
  const draft = buildTableDraft(
    parseOrThrow(createTableSchema, { number: ' T1 ', capacity: 4, zoneId: ZONE_ID }),
    CONTEXT,
    [],
    [{ id: ZONE_ID, name: 'Salle' }],
    NOW
  )
  assert.equal(draft.number, 'T1')
  assert.equal(draft.capacity, 4)
  assert.equal(draft.zoneId, ZONE_ID)
  assert.equal(draft.state, 'FREE')

  assert.throws(
    () => buildTableDraft(parseOrThrow(createTableSchema, { number: 't1', capacity: 4 }), CONTEXT, [tableRecord()], [], NOW),
    (error: unknown) => (error as { code?: string }).code === 'CONFLICT'
  )
  assert.throws(
    () => buildTableDraft(parseOrThrow(createTableSchema, { number: 'T9', capacity: 4, zoneId: ZONE_ID }), CONTEXT, [], [], NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
  assert.throws(
    () => parseOrThrow(createTableSchema, { number: 'T9', capacity: 0 }),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})
