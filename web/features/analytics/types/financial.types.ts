import type { Payment, PaymentCorrection } from "../../payments/types/payments.types";
import type { CashSession } from "../../cash/types/cash.types";
import type { Expense } from "../../expenses/types/expenses.types";

export type FinancialMovementKind = "ENCAISSEMENT" | "CORRECTION" | "DEPENSE" | "ECART_CAISSE";

export type FinancialMovementDirection = "ENTREE" | "SORTIE" | "NEUTRE";

export type FinancialMovementStatus = "CONFIRME" | "EN_ATTENTE" | "ANNULE" | "REMBOURSE";

export type FinancialMovement = {
  id: string;
  kind: FinancialMovementKind;
  label: string;
  detail: string;
  amountCents: number;
  direction: FinancialMovementDirection;
  status: FinancialMovementStatus;
  at: string;
  method: string;
  sourceId: string;
  href: string | null;
  origin: "demo" | "local" | "session";
};

export type FinancialMethodTotal = {
  method: string;
  label: string;
  confirmedCents: number;
  pendingCents: number;
  count: number;
};

export type FinancialSummary = {
  confirmedIncomeCents: number;
  pendingCents: number;
  expenseCents: number;
  cancelledExpenseCents: number;
  correctionCents: number;
  cashDifferenceCents: number;
  netCents: number;
  byMethod: FinancialMethodTotal[];
};

export type FinancialHistoryInput = {
  payments: readonly Payment[];
  corrections: readonly PaymentCorrection[];
  expenses: readonly Expense[];
  cashSessions: readonly CashSession[];
};
