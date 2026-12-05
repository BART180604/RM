export type ActivityEntry = {
  id: string;
  at: string;
  actor: string;
  action: string;
  targetType:
    | "RESERVATION"
    | "PAIEMENT"
    | "DEPENSE"
    | "PARAMETRE"
    | "EQUIPE"
    | "MENU"
    | "CATALOGUE";
  targetId: string;
  detail: string;
  origin: "local" | "demo";
};

export const activityStorageKey = "restaumanager.activity-log.v1";
export const activityUpdatedEvent = "restaumanager:activity-log-updated";

function isActivityEntry(value: unknown): value is ActivityEntry {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const entry = value as Partial<ActivityEntry>;
  return (
    typeof entry.id === "string" &&
    typeof entry.at === "string" &&
    typeof entry.actor === "string" &&
    typeof entry.action === "string" &&
    typeof entry.targetType === "string" &&
    typeof entry.targetId === "string" &&
    typeof entry.detail === "string"
  );
}

export function parseActivity(raw: string | null): ActivityEntry[] {
  if (!raw) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isActivityEntry) : [];
  } catch {
    return [];
  }
}

export function readActivity(): ActivityEntry[] {
  return parseActivity(window.localStorage.getItem(activityStorageKey));
}

export function recordActivity(entry: Omit<ActivityEntry, "id" | "at" | "origin">): ActivityEntry[] {
  const saved: ActivityEntry = {
    ...entry,
    id:
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? `ACT-${crypto.randomUUID()}`
        : `ACT-${Date.now()}`,
    at: new Date().toISOString(),
    origin: "local",
  };
  const entries = [saved, ...readActivity()].slice(0, 120);
  window.localStorage.setItem(activityStorageKey, JSON.stringify(entries));
  window.dispatchEvent(new Event(activityUpdatedEvent));
  return entries;
}

export function demoActivity(now: Date = new Date()): ActivityEntry[] {
  const at = (minutesAgo: number) => new Date(now.getTime() - minutesAgo * 60_000).toISOString();
  return [
    {
      id: "ACT-DEMO-01",
      at: at(12),
      actor: "Propriétaire",
      action: "Réservation confirmée",
      targetType: "RESERVATION",
      targetId: "RES-DEMO-01",
      detail: "Donnée fictive de démonstration.",
      origin: "demo",
    },
    {
      id: "ACT-DEMO-02",
      at: at(38),
      actor: "Propriétaire",
      action: "Clôture de caisse",
      targetType: "PAIEMENT",
      targetId: "SESSION-DEMO",
      detail: "Écart de caisse justifié dans les données fictives.",
      origin: "demo",
    },
    {
      id: "ACT-DEMO-03",
      at: at(95),
      actor: "Propriétaire",
      action: "Paramètres du restaurant consultés",
      targetType: "PARAMETRE",
      targetId: "restaurant",
      detail: "Aucune modification n'a été enregistrée.",
      origin: "demo",
    },
  ];
}
