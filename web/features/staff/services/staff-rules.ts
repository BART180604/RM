import type {
  Permission,
  StaffDraftInput,
  StaffErrors,
  StaffEvent,
  StaffMember,
  StaffRole,
} from "../types/staff.types";

export const staffRoles: StaffRole[] = [
  "PROPRIETAIRE",
  "GESTIONNAIRE",
  "CAISSIER",
  "CUISINE",
  "LIVREUR",
];

const roleLabels: Record<StaffRole, string> = {
  PROPRIETAIRE: "Propriétaire",
  GESTIONNAIRE: "Gestionnaire",
  CAISSIER: "Caissier",
  CUISINE: "Cuisine",
  LIVREUR: "Livreur",
};

export const statusLabels = {
  ACTIF: "Accès actif",
  INVITATION: "Invitation à confirmer",
  DESACTIVE: "Accès désactivé",
} as const;

export const permissionLabels: Record<Permission, string> = {
  "orders.read": "Voir les commandes",
  "orders.write": "Saisir une commande",
  "catalog.read": "Voir le menu",
  "catalog.price.write": "Modifier un prix",
  "production.read": "Voir la production",
  "production.write": "Mettre à jour la production",
  "stock.read": "Voir le stock",
  "stock.write": "Enregistrer un mouvement",
  "payments.read": "Voir les paiements",
  "payments.create": "Encaisser",
  "payments.refund": "Rembourser",
  "cash.read": "Voir la caisse",
  "cash.close": "Clôturer la caisse",
  "deliveries.read": "Voir les livraisons",
  "deliveries.write": "Mettre à jour une livraison",
  "team.read": "Voir l'équipe",
  "team.roles.write": "Gérer les rôles",
};

export const permissionGroups: { label: string; permissions: Permission[] }[] = [
  { label: "Commandes", permissions: ["orders.read", "orders.write"] },
  { label: "Catalogue", permissions: ["catalog.read", "catalog.price.write"] },
  { label: "Production", permissions: ["production.read", "production.write"] },
  { label: "Stock", permissions: ["stock.read", "stock.write"] },
  { label: "Paiements", permissions: ["payments.read", "payments.create", "payments.refund"] },
  { label: "Caisse", permissions: ["cash.read", "cash.close"] },
  { label: "Livraisons", permissions: ["deliveries.read", "deliveries.write"] },
  { label: "Équipe", permissions: ["team.read", "team.roles.write"] },
];

export const rolePermissions: Record<StaffRole, Permission[]> = {
  PROPRIETAIRE: Object.keys(permissionLabels) as Permission[],
  GESTIONNAIRE: [
    "orders.read",
    "orders.write",
    "catalog.read",
    "production.read",
    "production.write",
    "stock.read",
    "stock.write",
    "payments.read",
    "payments.create",
    "payments.refund",
    "cash.read",
    "cash.close",
    "deliveries.read",
    "deliveries.write",
    "team.read",
  ],
  CAISSIER: [
    "orders.read",
    "orders.write",
    "catalog.read",
    "payments.read",
    "payments.create",
    "cash.read",
  ],
  CUISINE: ["orders.read", "production.read", "production.write", "stock.read"],
  LIVREUR: ["orders.read", "deliveries.read", "deliveries.write"],
};

export function roleLabel(role: StaffRole): string {
  return roleLabels[role];
}

export function statusLabel(status: StaffMember["status"]): string {
  return statusLabels[status];
}

export function can(role: StaffRole, permission: Permission): boolean {
  return rolePermissions[role].includes(permission);
}

export function assertCan(role: StaffRole, permission: Permission): void {
  if (!can(role, permission)) {
    throw new Error(`${roleLabel(role)} ne peut pas ${permissionLabels[permission].toLowerCase()}.`);
  }
}

export function normalizePhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  return digits.length > 8 && digits.startsWith("229") ? digits.slice(3) : digits;
}

export function formatPhone(phone: string): string {
  const digits = normalizePhone(phone);
  if (digits.length === 8) {
    return `${digits.slice(0, 2)} ${digits.slice(2, 4)} ${digits.slice(4, 6)} ${digits.slice(6)}`;
  }
  return phone.trim();
}

export function splitEstablishments(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export function staffInitials(name: string): string {
  const parts = name
    .replace(/[^\p{L}\s]/gu, " ")
    .split(/\s+/)
    .filter((part) => part.length > 0 && part.toLocaleLowerCase("fr-FR") !== "exemple");
  return (
    parts
      .slice(0, 2)
      .map((part) => part[0]?.toLocaleUpperCase("fr-FR") ?? "")
      .join("") || "EQ"
  );
}

export function validateStaffDraft(
  input: StaffDraftInput,
  existing: StaffMember[] = [],
  excludeId?: string,
): StaffErrors {
  const errors: StaffErrors = {};
  const name = input.name.trim();
  const phone = normalizePhone(input.phone);
  const email = input.email.trim();

  if (name.length < 2) {
    errors.name = "Indiquez un nom d'au moins deux caractères.";
  }
  if (!staffRoles.includes(input.role)) {
    errors.role = "Choisissez un rôle connu.";
  }
  if (phone.length < 8 && email.length === 0) {
    errors.phone = "Indiquez un téléphone ou une adresse e-mail.";
  } else if (phone.length >= 8 && existing.some((member) => member.id !== excludeId && normalizePhone(member.phone) === phone)) {
    errors.phone = "Ce numéro est déjà associé à un membre de l'équipe.";
  }
  if (email.length > 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Vérifiez l'adresse e-mail.";
  }

  const otherOwners = existing.filter(
    (member) => member.id !== excludeId && member.role === "PROPRIETAIRE",
  );
  const current = excludeId ? existing.find((member) => member.id === excludeId) : undefined;
  if (input.role === "PROPRIETAIRE" && otherOwners.length > 0) {
    errors.role = "Un seul propriétaire peut être enregistré dans cet aperçu.";
  }
  if (
    input.role !== "PROPRIETAIRE" &&
    current?.role === "PROPRIETAIRE" &&
    otherOwners.length === 0
  ) {
    errors.role = "Un propriétaire doit rester associé à l'établissement.";
  }

  return errors;
}

function firstError(errors: StaffErrors): void {
  const message = Object.values(errors)[0];
  if (message) {
    throw new Error(message);
  }
}

function draftToFields(input: StaffDraftInput) {
  return {
    name: input.name.trim(),
    phone: input.phone.trim(),
    email: input.email.trim(),
    role: input.role,
    establishmentIds: splitEstablishments(input.establishmentLine),
    note: input.note.trim(),
  };
}

export function createStaffMember({
  input,
  id,
  createdAt,
  existing = [],
}: {
  input: StaffDraftInput;
  id: string;
  createdAt: string;
  existing?: StaffMember[];
}): StaffMember {
  firstError(validateStaffDraft(input, existing));
  const fields = draftToFields(input);
  const creation: StaffEvent = {
    id: `EVT-${id}-CREATION`,
    type: "CREATION",
    at: createdAt,
    actor: "Aperçu local",
    note: `Fiche créée avec le rôle ${roleLabel(fields.role)}.`,
  };
  return {
    id,
    ...fields,
    status: "ACTIF",
    createdAt,
    deactivatedAt: null,
    deactivationReason: null,
    history: [creation],
    origin: "local",
  };
}

export function updateStaffMember(
  member: StaffMember,
  input: StaffDraftInput,
  existing: StaffMember[] = [],
): StaffMember {
  firstError(validateStaffDraft(input, existing, member.id));
  const fields = draftToFields(input);
  const history =
    fields.role === member.role
      ? member.history
      : [
          ...member.history,
          {
            id: `EVT-${member.id}-ROLE-${Date.now()}`,
            type: "ROLE_CHANGE" as const,
            at: new Date().toISOString(),
            actor: "Aperçu local",
            note: `${roleLabel(member.role)} → ${roleLabel(fields.role)}`,
          },
        ];
  return { ...member, ...fields, history };
}

export function deactivateStaffMember(
  member: StaffMember,
  { reason, at, actor }: { reason: string; at: string; actor: string },
): StaffMember {
  if (member.role === "PROPRIETAIRE") {
    throw new Error("Le propriétaire ne peut pas être désactivé.");
  }
  if (member.status === "DESACTIVE") {
    throw new Error("Cet accès est déjà désactivé.");
  }
  if (reason.trim().length < 3) {
    throw new Error("Indiquez le motif de la désactivation.");
  }
  if (actor.trim().length < 2) {
    throw new Error("Indiquez qui désactive l'accès.");
  }
  const event: StaffEvent = {
    id: `EVT-${member.id}-DESACTIVATION-${at}`,
    type: "DESACTIVATION",
    at,
    actor: actor.trim(),
    note: reason.trim(),
  };
  return {
    ...member,
    status: "DESACTIVE",
    deactivatedAt: at,
    deactivationReason: reason.trim(),
    history: [event, ...member.history],
  };
}

export function reactivateStaffMember(
  member: StaffMember,
  { at, actor }: { at: string; actor: string },
): StaffMember {
  if (member.status !== "DESACTIVE") {
    throw new Error("Cet accès est déjà actif.");
  }
  if (actor.trim().length < 2) {
    throw new Error("Indiquez qui réactive l'accès.");
  }
  const event: StaffEvent = {
    id: `EVT-${member.id}-REACTIVATION-${at}`,
    type: "REACTIVATION",
    at,
    actor: actor.trim(),
    note: "Accès réactivé ; l'historique de désactivation est conservé.",
  };
  return {
    ...member,
    status: "ACTIF",
    history: [event, ...member.history],
  };
}

export function searchStaffMembers(members: StaffMember[], query: string): StaffMember[] {
  const needle = query
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("fr-FR")
    .trim();
  if (needle.length === 0) {
    return members;
  }
  return members.filter((member) =>
    [member.name, member.phone, member.email, roleLabel(member.role), ...member.establishmentIds]
      .join(" ")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("fr-FR")
      .includes(needle),
  );
}
