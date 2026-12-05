import type {
  DiningTable,
  Reservation,
  ReservationActionInput,
  ReservationChannel,
  ReservationDraftInput,
  ReservationErrors,
  ReservationEvent,
  ReservationMutationContext,
  ReservationStatus,
  ReservationTotals,
} from "../types/reservations.types";

export const reservationsTimeZone = "Africa/Porto-Novo";
export const defaultReservationDurationMinutes = 90;
export const minReservationDurationMinutes = 30;
export const maxReservationDurationMinutes = 300;
export const maxPartySize = 40;

export const activeReservationStatuses: readonly ReservationStatus[] = [
  "DEMANDEE",
  "CONFIRMEE",
  "INSTALLEE",
];

const terminalStatuses: readonly ReservationStatus[] = ["HONOREE", "ANNULEE", "ABSENT"];

const statusLabels: Record<ReservationStatus, string> = {
  DEMANDEE: "Demande reçue",
  CONFIRMEE: "Confirmée",
  INSTALLEE: "Installée",
  HONOREE: "Honorée",
  ANNULEE: "Annulée",
  ABSENT: "Absence constatée",
};

const statusTones: Record<ReservationStatus, "neutral" | "success" | "warning" | "danger" | "sage"> = {
  DEMANDEE: "warning",
  CONFIRMEE: "sage",
  INSTALLEE: "success",
  HONOREE: "success",
  ANNULEE: "danger",
  ABSENT: "danger",
};

const channelLabels: Record<ReservationChannel, string> = {
  telephone: "Téléphone",
  whatsapp: "WhatsApp",
  "sur-place": "Sur place",
  autre: "Autre canal",
};

const actionEvents: Record<
  Exclude<ReservationActionInput["action"], "ASSIGNER_TABLE">,
  { type: ReservationEvent["type"]; label: string; status: ReservationStatus }
> = {
  CONFIRMER: { type: "CONFIRMATION", label: "Réservation confirmée", status: "CONFIRMEE" },
  INSTALLER: { type: "INSTALLATION", label: "Client installé", status: "INSTALLEE" },
  HONORER: { type: "HONOREE", label: "Service honoré", status: "HONOREE" },
  ANNULER: { type: "ANNULATION", label: "Réservation annulée", status: "ANNULEE" },
  ABSENT: { type: "ABSENT", label: "Absence constatée", status: "ABSENT" },
};

const allowedTransitions: Record<ReservationStatus, ReservationStatus[]> = {
  DEMANDEE: ["CONFIRMEE", "ANNULEE"],
  CONFIRMEE: ["INSTALLEE", "ANNULEE", "ABSENT"],
  INSTALLEE: ["HONOREE", "ANNULEE"],
  HONOREE: [],
  ANNULEE: [],
  ABSENT: [],
};

function parts(value: string | Date): Record<string, string> {
  const date = typeof value === "string" ? new Date(value) : value;
  const formatted = new Intl.DateTimeFormat("en-GB", {
    timeZone: reservationsTimeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  return Object.fromEntries(formatted.map((part) => [part.type, part.value]));
}

export function serviceDate(value: string | Date = new Date()): string {
  const valueParts = parts(value);
  return `${valueParts.year}-${valueParts.month}-${valueParts.day}`;
}

export function todayServiceDate(now: Date = new Date()): string {
  return serviceDate(now);
}

export function addDays(day: string, amount: number): string {
  const date = new Date(`${day}T12:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

export function startOfWeek(day: string): string {
  const date = new Date(`${day}T12:00:00.000Z`);
  const weekDay = date.getUTCDay();
  const delta = weekDay === 0 ? -6 : 1 - weekDay;
  return addDays(day, delta);
}

export function weekDays(day: string): string[] {
  const first = startOfWeek(day);
  return Array.from({ length: 7 }, (_, index) => addDays(first, index));
}

export function buildStartsAt(date: string, time: string): string {
  return new Date(`${date}T${time}:00.000+01:00`).toISOString();
}

export function timeFromStartsAt(startsAt: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: reservationsTimeZone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(startsAt));
}

export function formatReservationDay(day: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${day}T12:00:00.000Z`));
}

export function formatShortDay(day: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(new Date(`${day}T12:00:00.000Z`));
}

export function formatReservationTime(startsAt: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: reservationsTimeZone,
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(startsAt));
}

export function formatReservationRange(reservation: Reservation): string {
  return `${formatReservationTime(reservation.startsAt)} · ${reservation.durationMinutes} min`;
}

export function statusLabel(status: ReservationStatus): string {
  return statusLabels[status];
}

export function statusTone(status: ReservationStatus): "neutral" | "success" | "warning" | "danger" | "sage" {
  return statusTones[status];
}

export function channelLabel(channel: ReservationChannel): string {
  return channelLabels[channel];
}

export function isTerminalStatus(status: ReservationStatus): boolean {
  return terminalStatuses.includes(status);
}

export function normalizePhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  return digits.length > 8 && digits.startsWith("229") ? digits.slice(3) : digits;
}

export function validatePhone(value: string): string | null {
  const digits = normalizePhone(value);
  if (digits.length < 8 || digits.length > 15) {
    return "Indiquez un numéro joignable, au moins 8 chiffres.";
  }
  return null;
}

export function formatPhone(value: string): string {
  const digits = normalizePhone(value);
  if (digits.length === 8) {
    return `${digits.slice(0, 2)} ${digits.slice(2, 4)} ${digits.slice(4, 6)} ${digits.slice(6)}`;
  }
  return value.trim();
}

export function tableById(tables: readonly DiningTable[], tableId: string | null): DiningTable | null {
  if (!tableId) {
    return null;
  }
  return tables.find((table) => table.id === tableId && table.active) ?? null;
}

export function tableLabel(tables: readonly DiningTable[], tableId: string | null): string {
  return tableById(tables, tableId)?.name ?? "Aucune table";
}

export function overlaps(
  left: { startsAt: string; durationMinutes: number },
  right: { startsAt: string; durationMinutes: number },
): boolean {
  const leftStart = new Date(left.startsAt).getTime();
  const leftEnd = leftStart + left.durationMinutes * 60_000;
  const rightStart = new Date(right.startsAt).getTime();
  const rightEnd = rightStart + right.durationMinutes * 60_000;
  return leftStart < rightEnd && rightStart < leftEnd;
}

export function tableHasConflict(
  candidate: { tableId: string | null; startsAt: string; durationMinutes: number },
  existing: readonly Reservation[],
  excludeId?: string,
): boolean {
  if (!candidate.tableId) {
    return false;
  }
  return existing.some(
    (reservation) =>
      reservation.id !== excludeId &&
      reservation.tableId === candidate.tableId &&
      activeReservationStatuses.includes(reservation.status) &&
      overlaps(candidate, reservation),
  );
}

export function tableCapacityError(partySize: number, table: DiningTable | null): string | null {
  if (!table) {
    return null;
  }
  if (!table.active) {
    return "Cette table est désactivée.";
  }
  if (partySize > table.capacity) {
    return `La table ${table.name} accueille au maximum ${table.capacity} couverts.`;
  }
  return null;
}

export function availableTables(
  tables: readonly DiningTable[],
  existing: readonly Reservation[],
  slot: { startsAt: string; durationMinutes: number },
  partySize: number,
  excludeId?: string,
): DiningTable[] {
  return tables.filter(
    (table) =>
      table.active &&
      table.capacity >= partySize &&
      !tableHasConflict({ tableId: table.id, ...slot }, existing, excludeId),
  );
}

function parsedNumber(value: string, label: string, errors: ReservationErrors, field: keyof ReservationDraftInput) {
  if (!/^\d+$/.test(value.trim())) {
    errors[field] = `${label} doit être un nombre entier.`;
    return null;
  }
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed)) {
    errors[field] = `${label} est trop grand.`;
    return null;
  }
  return parsed;
}

export function validateReservationDraft(
  input: ReservationDraftInput,
  context: ReservationMutationContext,
): ReservationErrors {
  const errors: ReservationErrors = {};
  const name = input.customerName.trim();
  const phoneError = validatePhone(input.customerPhone);

  if (name.length < 2) {
    errors.customerName = "Indiquez un nom d'au moins deux caractères.";
  }
  if (phoneError) {
    errors.customerPhone = phoneError;
  }

  const partySize = parsedNumber(input.partySize, "Le nombre de couverts", errors, "partySize");
  if (partySize !== null && (partySize < 1 || partySize > maxPartySize)) {
    errors.partySize = `Indiquez entre 1 et ${maxPartySize} couverts.`;
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
    errors.date = "Choisissez une date valide.";
  }
  if (!/^\d{2}:\d{2}$/.test(input.time)) {
    errors.time = "Choisissez une heure valide.";
  }

  const duration = parsedNumber(
    input.durationMinutes,
    "La durée",
    errors,
    "durationMinutes",
  );
  if (
    duration !== null &&
    (duration < minReservationDurationMinutes ||
      duration > maxReservationDurationMinutes ||
      duration % 15 !== 0)
  ) {
    errors.durationMinutes = `Choisissez une durée entre ${minReservationDurationMinutes} et ${maxReservationDurationMinutes} minutes, par tranches de 15.`;
  }

  if (!Object.keys(channelLabels).includes(input.channel)) {
    errors.channel = "Choisissez un canal connu.";
  }

  if (!errors.date && !errors.time && duration !== null) {
    const startsAt = buildStartsAt(input.date, input.time);
    if (Number.isNaN(new Date(startsAt).getTime())) {
      errors.time = "Cette date et cette heure ne sont pas valides.";
    } else if (new Date(startsAt).getTime() < context.now.getTime() - 5 * 60_000) {
      const sameReservation = context.existing.some(
        (reservation) => reservation.id === context.excludeId,
      );
      if (!sameReservation) {
        errors.time = "Choisissez une heure à venir.";
      }
    }

    if (!errors.time) {
      const table = tableById(context.tables, input.tableId || null);
      if (input.tableId) {
        if (!table) {
          errors.tableId = "Cette table n'existe pas ou n'est plus active.";
        } else if (partySize !== null) {
          const capacityError = tableCapacityError(partySize, table);
          if (capacityError) {
            errors.tableId = capacityError;
          }
        }
        if (!errors.tableId && tableHasConflict(
          { tableId: input.tableId, startsAt, durationMinutes: duration },
          context.existing,
          context.excludeId,
        )) {
          errors.tableId = "Cette table est déjà occupée sur ce créneau.";
        }
      }
    }
  }

  if (input.preferences.trim().length > 500) {
    errors.preferences = "Les préférences sont limitées à 500 caractères.";
  }
  if (input.note.trim().length > 500) {
    errors.note = "La note est limitée à 500 caractères.";
  }

  return errors;
}

export function hasErrors(errors: ReservationErrors): boolean {
  return Object.keys(errors).length > 0;
}

let fallbackEventCounter = 0;

function eventId(reservationId: string, type: ReservationEvent["type"]): string {
  fallbackEventCounter += 1;
  return `${reservationId}-${type}-${Date.now()}-${fallbackEventCounter}`;
}

function creationEvent(reservationId: string, detail: string, author: string, at: string): ReservationEvent {
  return {
    id: eventId(reservationId, "CREATION"),
    type: "CREATION",
    label: "Réservation enregistrée",
    detail,
    author,
    at,
  };
}

function summary(reservation: Reservation, tables: readonly DiningTable[]): string {
  return `${reservation.partySize} couvert${reservation.partySize > 1 ? "s" : ""} · ${formatReservationDay(
    serviceDate(reservation.startsAt),
  )} à ${formatReservationTime(reservation.startsAt)} · ${tableLabel(tables, reservation.tableId)}`;
}

export function createReservation({
  input,
  context,
}: {
  input: ReservationDraftInput;
  context: ReservationMutationContext;
}): Reservation {
  const errors = validateReservationDraft(input, context);
  if (hasErrors(errors)) {
    throw new Error(Object.values(errors)[0] ?? "La réservation n'a pas pu être enregistrée.");
  }

  const id = `RES-LOCAL-${crypto.randomUUID()}`;
  const startsAt = buildStartsAt(input.date, input.time);
  const now = context.now.toISOString();
  const reservation: Reservation = {
    id,
    customerName: input.customerName.trim(),
    customerPhone: normalizePhone(input.customerPhone),
    partySize: Number(input.partySize),
    startsAt,
    durationMinutes: Number(input.durationMinutes),
    tableId: input.tableId || null,
    status: "DEMANDEE",
    channel: input.channel,
    preferences: input.preferences.trim(),
    note: input.note.trim(),
    createdAt: now,
    updatedAt: now,
    cancelledAt: null,
    cancelReason: null,
    origin: "local",
    history: [],
  };
  reservation.history = [
    creationEvent(
      id,
      `${summary(reservation, context.tables)}. Demande enregistrée ici, à confirmer.`,
      "Propriétaire",
      now,
    ),
  ];
  return reservation;
}

export function updateReservation({
  reservation,
  input,
  context,
}: {
  reservation: Reservation;
  input: ReservationDraftInput;
  context: ReservationMutationContext;
}): Reservation {
  if (isTerminalStatus(reservation.status)) {
    throw new Error("Une réservation terminée ne se réécrit pas : créez une nouvelle demande si nécessaire.");
  }
  const errors = validateReservationDraft(input, { ...context, excludeId: reservation.id });
  if (hasErrors(errors)) {
    throw new Error(Object.values(errors)[0] ?? "La réservation n'a pas pu être modifiée.");
  }

  const updated: Reservation = {
    ...reservation,
    customerName: input.customerName.trim(),
    customerPhone: normalizePhone(input.customerPhone),
    partySize: Number(input.partySize),
    startsAt: buildStartsAt(input.date, input.time),
    durationMinutes: Number(input.durationMinutes),
    tableId: input.tableId || null,
    channel: input.channel,
    preferences: input.preferences.trim(),
    note: input.note.trim(),
    updatedAt: context.now.toISOString(),
  };
  return {
    ...updated,
    history: [
      {
        id: eventId(reservation.id, "MODIFICATION"),
        type: "MODIFICATION",
        label: "Réservation modifiée",
        detail: `${summary(updated, context.tables)}. L'historique précédent est conservé.`,
        author: context.author,
        at: context.now.toISOString(),
      },
      ...reservation.history,
    ],
  };
}

export function applyReservationAction(
  reservation: Reservation,
  input: ReservationActionInput,
): Reservation {
  const author = input.author.trim();
  const reason = input.reason.trim();
  const at = input.now.toISOString();

  if (author.length < 2) {
    throw new Error("Indiquez l'auteur de l'action.");
  }

  if (input.action === "ASSIGNER_TABLE") {
    if (!input.tableId) {
      throw new Error("Choisissez une table.");
    }
    if (isTerminalStatus(reservation.status)) {
      throw new Error("Une réservation terminée ne change plus de table.");
    }
    const table = tableById(input.tables, input.tableId);
    if (!table) {
      throw new Error("Cette table n'existe pas ou n'est plus active.");
    }
    const capacityError = tableCapacityError(reservation.partySize, table);
    if (capacityError) {
      throw new Error(capacityError);
    }
    if (tableHasConflict(
      {
        tableId: input.tableId,
        startsAt: reservation.startsAt,
        durationMinutes: reservation.durationMinutes,
      },
      input.existing,
      reservation.id,
    )) {
      throw new Error("Cette table est déjà occupée sur ce créneau.");
    }
    if (reservation.tableId === input.tableId) {
      return reservation;
    }
    return {
      ...reservation,
      tableId: input.tableId,
      updatedAt: at,
      history: [
        {
          id: eventId(reservation.id, "TABLE_ASSIGNEE"),
          type: "TABLE_ASSIGNEE",
          label: "Table attribuée",
          detail: `${table.name} · capacité ${table.capacity} couverts.`,
          author,
          at,
        },
        ...reservation.history,
      ],
    };
  }

  const target = actionEvents[input.action];
  if (!allowedTransitions[reservation.status].includes(target.status)) {
    throw new Error(
      `Transition refusée : ${statusLabel(reservation.status)} ne peut pas devenir ${statusLabel(target.status)}.`,
    );
  }

  if ((input.action === "ANNULER" || input.action === "ABSENT") && reason.length < 3) {
    throw new Error("Indiquez un motif d'au moins trois caractères.");
  }

  if (input.action === "INSTALLER") {
    const table = tableById(input.tables, reservation.tableId);
    if (!table) {
      throw new Error("Attribuez une table avant d'installer les clients.");
    }
    const capacityError = tableCapacityError(reservation.partySize, table);
    if (capacityError) {
      throw new Error(capacityError);
    }
  }

  const next: Reservation = {
    ...reservation,
    status: target.status,
    updatedAt: at,
  };
  if (input.action === "ANNULER") {
    next.cancelledAt = at;
    next.cancelReason = reason;
  }

  return {
    ...next,
    history: [
      {
        id: eventId(reservation.id, target.type),
        type: target.type,
        label: target.label,
        detail: reason || `${target.label} par ${author}. L'historique est conservé.`,
        author,
        at,
      },
      ...reservation.history,
    ],
  };
}

export function reservationsForDay(
  reservations: readonly Reservation[],
  day: string,
): Reservation[] {
  return reservations
    .filter((reservation) => serviceDate(reservation.startsAt) === day)
    .sort((left, right) => left.startsAt.localeCompare(right.startsAt));
}

export function reservationsForWeek(
  reservations: readonly Reservation[],
  day: string,
): Record<string, Reservation[]> {
  return Object.fromEntries(
    weekDays(day).map((weekDay) => [weekDay, reservationsForDay(reservations, weekDay)]),
  );
}

export function reservationTotals(reservations: readonly Reservation[]): ReservationTotals {
  return reservations.reduce<ReservationTotals>(
    (totals, reservation) => {
      if (reservation.status === "ANNULEE" || reservation.status === "ABSENT") {
        return totals;
      }
      totals.reservations += 1;
      totals.covers += reservation.partySize;
      if (reservation.status === "CONFIRMEE" || reservation.status === "INSTALLEE") {
        totals.confirmed += 1;
      } else {
        totals.pending += 1;
      }
      if (!reservation.tableId) {
        totals.withoutTable += 1;
      }
      return totals;
    },
    { reservations: 0, covers: 0, confirmed: 0, pending: 0, withoutTable: 0 },
  );
}

export function occupiedTables(
  reservations: readonly Reservation[],
  tables: readonly DiningTable[],
): { table: DiningTable; reservation: Reservation | null }[] {
  return tables.map((table) => {
    const reservation =
      reservations.find(
        (item) =>
          item.tableId === table.id &&
          (item.status === "INSTALLEE" || item.status === "CONFIRMEE"),
      ) ?? null;
    return { table, reservation };
  });
}
