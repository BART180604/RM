export type RecordOrigin = "demo" | "local";

export type StaffRole = "PROPRIETAIRE" | "GESTIONNAIRE" | "CAISSIER" | "CUISINE" | "LIVREUR";

export type StaffStatus = "ACTIF" | "INVITATION" | "DESACTIVE";

export type Permission =
  | "orders.read"
  | "orders.write"
  | "catalog.read"
  | "catalog.price.write"
  | "production.read"
  | "production.write"
  | "stock.read"
  | "stock.write"
  | "payments.read"
  | "payments.create"
  | "payments.refund"
  | "cash.read"
  | "cash.close"
  | "deliveries.read"
  | "deliveries.write"
  | "team.read"
  | "team.roles.write";

export type StaffEventType = "CREATION" | "ROLE_CHANGE" | "DESACTIVATION" | "REACTIVATION";

export type StaffEvent = {
  id: string;
  type: StaffEventType;
  at: string;
  actor: string;
  note: string;
};

export type StaffMember = {
  id: string;
  name: string;
  phone: string;
  email: string;
  role: StaffRole;
  status: StaffStatus;
  establishmentIds: string[];
  note: string;
  createdAt: string;
  deactivatedAt: string | null;
  deactivationReason: string | null;
  history: StaffEvent[];
  origin: RecordOrigin;
};

export type StaffDraftInput = {
  name: string;
  phone: string;
  email: string;
  role: StaffRole;
  establishmentLine: string;
  note: string;
};

export type StaffErrors = Partial<Record<keyof StaffDraftInput, string>>;
