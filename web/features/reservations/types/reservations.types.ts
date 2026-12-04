export type ReservationStatus =
  | "DEMANDEE"
  | "CONFIRMEE"
  | "INSTALLEE"
  | "HONOREE"
  | "ANNULEE"
  | "ABSENT";

export type ReservationChannel = "telephone" | "whatsapp" | "sur-place" | "autre";

export type ReservationEventType =
  | "CREATION"
  | "MODIFICATION"
  | "CONFIRMATION"
  | "TABLE_ASSIGNEE"
  | "INSTALLATION"
  | "HONOREE"
  | "ANNULATION"
  | "ABSENT";

export type ReservationEvent = {
  id: string;
  type: ReservationEventType;
  label: string;
  detail: string;
  author: string;
  at: string;
};

export type DiningZone = {
  id: string;
  name: string;
  note: string;
};

export type DiningTable = {
  id: string;
  name: string;
  zoneId: string;
  capacity: number;
  active: boolean;
  note: string;
};

export type Reservation = {
  id: string;
  customerName: string;
  customerPhone: string;
  partySize: number;
  startsAt: string;
  durationMinutes: number;
  tableId: string | null;
  status: ReservationStatus;
  channel: ReservationChannel;
  preferences: string;
  note: string;
  createdAt: string;
  updatedAt: string;
  cancelledAt: string | null;
  cancelReason: string | null;
  origin: "demo" | "local";
  history: ReservationEvent[];
};

export type ReservationDraftInput = {
  customerName: string;
  customerPhone: string;
  partySize: string;
  date: string;
  time: string;
  durationMinutes: string;
  channel: ReservationChannel;
  tableId: string;
  preferences: string;
  note: string;
};

export type ReservationErrors = Partial<Record<keyof ReservationDraftInput | "form", string>>;

export type ReservationAction =
  | "CONFIRMER"
  | "INSTALLER"
  | "HONORER"
  | "ANNULER"
  | "ABSENT"
  | "ASSIGNER_TABLE";

export type ReservationMutationContext = {
  now: Date;
  author: string;
  tables: readonly DiningTable[];
  existing: readonly Reservation[];
  excludeId?: string;
};

export type ReservationActionInput = {
  action: ReservationAction;
  author: string;
  reason: string;
  tableId?: string;
  now: Date;
  tables: readonly DiningTable[];
  existing: readonly Reservation[];
};

export type ReservationTotals = {
  reservations: number;
  covers: number;
  confirmed: number;
  pending: number;
  withoutTable: number;
};
