import { assertXofAmount, formatXofAmount } from "@/shared/utils/formatPrice";
import type { CurrencyCode } from "../../catalog/types/catalog.types";
import type { CashMovement, CashSession } from "../types/cash.types";

export function createCashSession({
  id,
  openedAt,
  openedBy,
  openingAmountCents,
  currency,
}: {
  id: string;
  openedAt: string;
  openedBy: string;
  openingAmountCents: number;
  currency: CurrencyCode;
}): CashSession {
  assertXofAmount(openingAmountCents, currency, "Fond initial");
  if (openingAmountCents < 0) {
    throw new Error("Le fond initial ne peut pas être négatif.");
  }
  if (openedBy.trim().length === 0) {
    throw new Error("Indiquez la personne qui ouvre la caisse.");
  }

  return {
    id,
    openedAt,
    openedBy: openedBy.trim(),
    openingAmountCents,
    currency,
    status: "OUVERTE",
    movements: [],
    closedAt: null,
    countedAmountCents: null,
    theoreticalAmountCents: null,
    differenceCents: null,
    justification: "",
  };
}

export function addCashMovement(
  session: CashSession,
  movement: Omit<CashMovement, "id"> & { id: string },
): CashSession {
  assertXofAmount(movement.amountCents, session.currency, "Mouvement de caisse");
  if (movement.amountCents <= 0) {
    throw new Error("Le mouvement doit être supérieur à zéro.");
  }
  if (session.status !== "OUVERTE") {
    throw new Error("La caisse est déjà clôturée.");
  }
  if (movement.label.trim().length === 0) {
    throw new Error("Indiquez le motif du mouvement.");
  }

  return {
    ...session,
    movements: [...session.movements, { ...movement, label: movement.label.trim() }],
  };
}

export function calculateTheoreticalCents(session: CashSession, cashPaymentsCents: number): number {
  assertXofAmount(cashPaymentsCents, session.currency, "Encaissements espèces");
  const movements = session.movements.reduce(
    (total, movement) => total + (movement.kind === "ENTREE" ? movement.amountCents : -movement.amountCents),
    0,
  );
  const theoretical = session.openingAmountCents + movements + cashPaymentsCents;
  if (theoretical < 0) {
    throw new Error("Le solde théorique ne peut pas être négatif.");
  }
  return theoretical;
}

export function closeCashSession({
  session,
  cashPaymentsCents,
  countedAmountCents,
  justification,
  closedAt,
}: {
  session: CashSession;
  cashPaymentsCents: number;
  countedAmountCents: number;
  justification: string;
  closedAt: string;
}): CashSession {
  if (session.status !== "OUVERTE") {
    throw new Error("Cette caisse est déjà clôturée.");
  }
  assertXofAmount(countedAmountCents, session.currency, "Montant compté");
  if (countedAmountCents < 0) {
    throw new Error("Le montant compté ne peut pas être négatif.");
  }

  const theoreticalAmountCents = calculateTheoreticalCents(session, cashPaymentsCents);
  const differenceCents = countedAmountCents - theoreticalAmountCents;

  if (differenceCents !== 0 && justification.trim().length === 0) {
    throw new Error("Un écart exige une justification écrite.");
  }

  return {
    ...session,
    status: "CLOTUREE",
    closedAt,
    countedAmountCents,
    theoreticalAmountCents,
    differenceCents,
    justification: justification.trim(),
  };
}

export function formatCashDifference(differenceCents: number, currency: CurrencyCode): string {
  assertXofAmount(differenceCents, currency, "Écart");
  if (differenceCents === 0) {
    return `Écart nul · ${formatXofAmount(0, currency)}`;
  }
  const sign = differenceCents > 0 ? "+" : "−";
  return `Écart ${sign}${formatXofAmount(Math.abs(differenceCents), currency)}`;
}
