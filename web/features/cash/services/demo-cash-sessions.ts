import { addCashMovement, createCashSession } from "./cash-rules";
import type { CashSession } from "../types/cash.types";

const opened = createCashSession({
  id: "CASSE-DEMO-01",
  openedAt: "2026-11-29T07:55:00.000Z",
  openedBy: "Caissière du jour",
  openingAmountCents: 10000,
  currency: "XOF",
});

const withMovement = addCashMovement(opened, {
  id: "CASSE-DEMO-01-M1",
  label: "Rendu de monnaie préparé",
  kind: "SORTIE",
  amountCents: 2000,
  createdAt: "2026-11-29T08:10:00.000Z",
});

export const demoCashSessions: CashSession[] = [withMovement];

export function findDemoCashSession(id: string): CashSession | undefined {
  return demoCashSessions.find((session) => session.id === id);
}
