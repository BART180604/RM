import type { CashSession } from "../types/cash.types";

type StatusTone = "neutral" | "success" | "warning" | "danger" | "sage" | "lavender";

export function cashStatusLabel(session: CashSession): string {
  if (session.status === "OUVERTE") {
    return "Caisse ouverte";
  }
  return session.differenceCents === 0 ? "Clôturée sans écart" : "Clôturée avec écart";
}

export function cashStatusTone(session: CashSession): StatusTone {
  if (session.status === "OUVERTE") {
    return "sage";
  }
  return session.differenceCents === 0 ? "success" : "warning";
}
