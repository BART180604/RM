"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  diningRoomUpdatedEvent,
  diningTablesStorageKey,
  diningZonesStorageKey,
  parseDiningTables,
  parseDiningZones,
  parseReservations,
  reservationsStorageKey,
  reservationsUpdatedEvent,
} from "../services/local-reservations";

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(reservationsUpdatedEvent, onStoreChange);
  window.addEventListener(diningRoomUpdatedEvent, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(reservationsUpdatedEvent, onStoreChange);
    window.removeEventListener(diningRoomUpdatedEvent, onStoreChange);
  };
}

function getReservationsSnapshot(): string | null {
  return window.localStorage.getItem(reservationsStorageKey);
}

function getTablesSnapshot(): string | null {
  return window.localStorage.getItem(diningTablesStorageKey);
}

function getZonesSnapshot(): string | null {
  return window.localStorage.getItem(diningZonesStorageKey);
}

function getServerSnapshot(): string | null {
  return null;
}

export function useLocalReservations() {
  const snapshot = useSyncExternalStore(subscribe, getReservationsSnapshot, getServerSnapshot);
  return useMemo(() => parseReservations(snapshot), [snapshot]);
}

export function useLocalDiningRoom() {
  const tablesSnapshot = useSyncExternalStore(subscribe, getTablesSnapshot, getServerSnapshot);
  const zonesSnapshot = useSyncExternalStore(subscribe, getZonesSnapshot, getServerSnapshot);
  return useMemo(
    () => ({
      tables: parseDiningTables(tablesSnapshot),
      zones: parseDiningZones(zonesSnapshot),
    }),
    [tablesSnapshot, zonesSnapshot],
  );
}
