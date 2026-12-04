import type { DiningTable, DiningZone, Reservation } from "../types/reservations.types";

export const reservationsStorageKey = "restaumanager.reservations.v1";
export const diningTablesStorageKey = "restaumanager.dining-tables.v1";
export const diningZonesStorageKey = "restaumanager.dining-zones.v1";
export const reservationsUpdatedEvent = "restaumanager:reservations-updated";
export const diningRoomUpdatedEvent = "restaumanager:dining-room-updated";

function isReservation(value: unknown): value is Reservation {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const reservation = value as Partial<Reservation>;
  return (
    typeof reservation.id === "string" &&
    typeof reservation.customerName === "string" &&
    typeof reservation.customerPhone === "string" &&
    typeof reservation.partySize === "number" &&
    typeof reservation.startsAt === "string" &&
    typeof reservation.durationMinutes === "number" &&
    typeof reservation.status === "string" &&
    Array.isArray(reservation.history)
  );
}

function isTable(value: unknown): value is DiningTable {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const table = value as Partial<DiningTable>;
  return (
    typeof table.id === "string" &&
    typeof table.name === "string" &&
    typeof table.zoneId === "string" &&
    typeof table.capacity === "number" &&
    typeof table.active === "boolean"
  );
}

function isZone(value: unknown): value is DiningZone {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const zone = value as Partial<DiningZone>;
  return typeof zone.id === "string" && typeof zone.name === "string";
}

function parseList<T>(raw: string | null, guard: (value: unknown) => value is T): T[] {
  if (!raw) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(guard) : [];
  } catch {
    return [];
  }
}

export function parseReservations(raw: string | null): Reservation[] {
  return parseList(raw, isReservation);
}

export function parseDiningTables(raw: string | null): DiningTable[] {
  return parseList(raw, isTable);
}

export function parseDiningZones(raw: string | null): DiningZone[] {
  return parseList(raw, isZone);
}

export function readReservations(): Reservation[] {
  return parseReservations(window.localStorage.getItem(reservationsStorageKey));
}

export function readDiningTables(): DiningTable[] {
  return parseDiningTables(window.localStorage.getItem(diningTablesStorageKey));
}

export function readDiningZones(): DiningZone[] {
  return parseDiningZones(window.localStorage.getItem(diningZonesStorageKey));
}

export function saveReservation(reservation: Reservation): Reservation[] {
  const reservations = [
    reservation,
    ...readReservations().filter((item) => item.id !== reservation.id),
  ].slice(0, 120);
  window.localStorage.setItem(reservationsStorageKey, JSON.stringify(reservations));
  window.dispatchEvent(new Event(reservationsUpdatedEvent));
  return reservations;
}

export function saveDiningTable(table: DiningTable): DiningTable[] {
  const tables = [table, ...readDiningTables().filter((item) => item.id !== table.id)].slice(0, 80);
  window.localStorage.setItem(diningTablesStorageKey, JSON.stringify(tables));
  window.dispatchEvent(new Event(diningRoomUpdatedEvent));
  return tables;
}

export function saveDiningZone(zone: DiningZone): DiningZone[] {
  const zones = [zone, ...readDiningZones().filter((item) => item.id !== zone.id)].slice(0, 40);
  window.localStorage.setItem(diningZonesStorageKey, JSON.stringify(zones));
  window.dispatchEvent(new Event(diningRoomUpdatedEvent));
  return zones;
}

export function findLocalReservation(id: string): Reservation | undefined {
  return readReservations().find((reservation) => reservation.id === id);
}
