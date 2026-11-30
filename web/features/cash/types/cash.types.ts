import type { CurrencyCode } from "../../catalog/types/catalog.types";

export type CashMovementKind = "ENTREE" | "SORTIE";

export type CashMovement = {
  id: string;
  label: string;
  kind: CashMovementKind;
  amountCents: number;
  createdAt: string;
};

export type CashSession = {
  id: string;
  openedAt: string;
  openedBy: string;
  openingAmountCents: number;
  currency: CurrencyCode;
  status: "OUVERTE" | "CLOTUREE";
  movements: CashMovement[];
  closedAt: string | null;
  countedAmountCents: number | null;
  theoreticalAmountCents: number | null;
  differenceCents: number | null;
  justification: string;
};
