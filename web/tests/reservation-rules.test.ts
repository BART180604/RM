import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  applyReservationAction,
  availableTables,
  createReservation,
  overlaps,
  reservationTotals,
  reservationsForDay,
  serviceDate,
  tableHasConflict,
  validateReservationDraft,
} from "../features/reservations/services/reservation-rules";
import type {
  DiningTable,
  Reservation,
  ReservationDraftInput,
} from "../features/reservations/types/reservations.types";

const tables: DiningTable[] = [
  { id: "T1", name: "Table 1", zoneId: "SALLE", capacity: 2, active: true, note: "" },
  { id: "T2", name: "Table 2", zoneId: "SALLE", capacity: 4, active: true, note: "" },
  { id: "T3", name: "Table 3", zoneId: "TERRASSE", capacity: 6, active: false, note: "" },
];

function reservation(overrides: Partial<Reservation> = {}): Reservation {
  return {
    id: "RES-1",
    customerName: "Mariam Adjamossi",
    customerPhone: "97123456",
    partySize: 2,
    startsAt: "2026-12-04T18:30:00.000Z",
    durationMinutes: 90,
    tableId: "T1",
    status: "CONFIRMEE",
    channel: "telephone",
    preferences: "",
    note: "",
    createdAt: "2026-12-03T09:00:00.000Z",
    updatedAt: "2026-12-03T09:00:00.000Z",
    cancelledAt: null,
    cancelReason: null,
    origin: "local",
    history: [],
    ...overrides,
  };
}

function draft(overrides: Partial<ReservationDraftInput> = {}): ReservationDraftInput {
  return {
    customerName: "Rachidath Bello",
    customerPhone: "95 44 55 66",
    partySize: "3",
    date: "2026-12-05",
    time: "19:30",
    durationMinutes: "90",
    channel: "telephone",
    tableId: "",
    preferences: "",
    note: "",
    ...overrides,
  };
}

const context = {
  now: new Date("2026-12-04T10:00:00.000Z"),
  author: "Propriétaire",
  tables,
  existing: [] as Reservation[],
};

describe("réservations et plan de salle", () => {
  it("détecte un chevauchement de créneaux, pas deux créneaux successifs", () => {
    const slot = { startsAt: "2026-12-04T19:00:00.000Z", durationMinutes: 90 };
    assert.equal(overlaps(slot, reservation()), true);
    assert.equal(
      overlaps(slot, reservation({ startsAt: "2026-12-04T20:30:00.000Z" })),
      false,
    );
  });

  it("signale une table déjà occupée sur le créneau", () => {
    assert.equal(
      tableHasConflict(
        { tableId: "T1", startsAt: "2026-12-04T19:00:00.000Z", durationMinutes: 90 },
        [reservation()],
      ),
      true,
    );
    assert.equal(
      tableHasConflict(
        { tableId: "T2", startsAt: "2026-12-04T19:00:00.000Z", durationMinutes: 90 },
        [reservation()],
      ),
      false,
    );
  });

  it("ignore une réservation annulée lors du calcul d'occupation", () => {
    assert.equal(
      tableHasConflict(
        { tableId: "T1", startsAt: "2026-12-04T19:00:00.000Z", durationMinutes: 90 },
        [reservation({ status: "ANNULEE" })],
      ),
      false,
    );
  });

  it("ne propose que des tables actives, assez grandes et libres", () => {
    const free = availableTables(
      tables,
      [reservation()],
      { startsAt: "2026-12-04T19:00:00.000Z", durationMinutes: 90 },
      4,
    );
    assert.deepEqual(free.map((table) => table.id), ["T2"]);
  });

  it("refuse une table trop petite pour le nombre de couverts", () => {
    const errors = validateReservationDraft(
      draft({ partySize: "4", tableId: "T1" }),
      context,
    );
    assert.match(errors.tableId ?? "", /au maximum 2 couverts/);
  });

  it("refuse une heure passée mais accepte une correction de la même demande", () => {
    const past = draft({ date: "2026-12-03", time: "19:00" });
    assert.match(validateReservationDraft(past, context).time ?? "", /heure à venir/);
    assert.equal(
      validateReservationDraft(past, { ...context, existing: [reservation({ id: "RES-9" })], excludeId: "RES-9" }).time,
      undefined,
    );
  });

  it("crée une demande sans table et la laisse à confirmer", () => {
    const created = createReservation({ input: draft(), context });
    assert.equal(created.status, "DEMANDEE");
    assert.equal(created.tableId, null);
    assert.equal(created.origin, "local");
    assert.equal(created.history.length, 1);
  });

  it("conserve la demande lors d'une annulation au lieu de la supprimer", () => {
    const cancelled = applyReservationAction(reservation(), {
      action: "ANNULER",
      author: "Propriétaire",
      reason: "Client a rappelé",
      now: new Date("2026-12-04T11:00:00.000Z"),
      tables,
      existing: [],
    });
    assert.equal(cancelled.status, "ANNULEE");
    assert.equal(cancelled.cancelReason, "Client a rappelé");
    assert.equal(cancelled.history[0]?.type, "ANNULATION");
  });

  it("exige un motif pour une annulation et une table pour une installation", () => {
    assert.throws(
      () =>
        applyReservationAction(reservation(), {
          action: "ANNULER",
          author: "Propriétaire",
          reason: "",
          now: new Date(),
          tables,
          existing: [],
        }),
      /motif/,
    );
    assert.throws(
      () =>
        applyReservationAction(reservation({ tableId: null }), {
          action: "INSTALLER",
          author: "Propriétaire",
          reason: "",
          now: new Date(),
          tables,
          existing: [],
        }),
      /Attribuez une table/,
    );
  });

  it("refuse une transition depuis un état terminal", () => {
    assert.throws(
      () =>
        applyReservationAction(reservation({ status: "HONOREE" }), {
          action: "CONFIRMER",
          author: "Propriétaire",
          reason: "",
          now: new Date(),
          tables,
          existing: [],
        }),
      /Transition refusée/,
    );
  });

  it("agrège couverts, confirmations et demandes sans table", () => {
    const totals = reservationTotals([
      reservation(),
      reservation({ id: "RES-2", status: "DEMANDEE", tableId: null, partySize: 4 }),
      reservation({ id: "RES-3", status: "ANNULEE", partySize: 9 }),
    ]);
    assert.deepEqual(totals, {
      reservations: 2,
      covers: 6,
      confirmed: 1,
      pending: 1,
      withoutTable: 1,
    });
  });

  it("regroupe les réservations par journée de service", () => {
    const day = serviceDate("2026-12-04T18:30:00.000Z");
    const list = reservationsForDay(
      [
        reservation({ id: "RES-A", startsAt: "2026-12-04T20:00:00.000Z" }),
        reservation({ id: "RES-B", startsAt: "2026-12-04T18:30:00.000Z" }),
        reservation({ id: "RES-C", startsAt: "2026-12-05T18:30:00.000Z" }),
      ],
      day,
    );
    assert.deepEqual(list.map((item) => item.id), ["RES-B", "RES-A"]);
  });
});
