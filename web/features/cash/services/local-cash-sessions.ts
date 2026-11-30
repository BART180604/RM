import type { CashSession } from "../types/cash.types";

export const cashSessionsStorageKey = "restaumanager.cash-sessions.v1";
export const cashSessionsUpdatedEvent = "restaumanager:cash-sessions-updated";

function isCashSession(value: unknown): value is CashSession {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const session = value as Partial<CashSession>;
  return (
    typeof session.id === "string" &&
    typeof session.openedAt === "string" &&
    typeof session.openingAmountCents === "number" &&
    session.currency === "XOF" &&
    (session.status === "OUVERTE" || session.status === "CLOTUREE") &&
    Array.isArray(session.movements)
  );
}

export function parseCashSessions(raw: string | null): CashSession[] {
  if (!raw) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isCashSession) : [];
  } catch {
    return [];
  }
}

export function readCashSessions(): CashSession[] {
  return parseCashSessions(window.localStorage.getItem(cashSessionsStorageKey));
}

export function saveCashSession(session: CashSession): CashSession[] {
  const sessions = [session, ...readCashSessions().filter((item) => item.id !== session.id)].slice(0, 20);
  window.localStorage.setItem(cashSessionsStorageKey, JSON.stringify(sessions));
  window.dispatchEvent(new Event(cashSessionsUpdatedEvent));
  return sessions;
}

export function findCashSession(id: string): CashSession | undefined {
  return readCashSessions().find((session) => session.id === id);
}
