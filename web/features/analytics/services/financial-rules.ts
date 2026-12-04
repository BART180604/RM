import type { Payment, PaymentCorrection } from "../../payments/types/payments.types";
import type { CashSession } from "../../cash/types/cash.types";
import {
  expenseCategoryLabels,
  expenseMethodLabels,
} from "../../expenses/services/expense-rules";
import type { Expense } from "../../expenses/types/expenses.types";
import type {
  FinancialHistoryInput,
  FinancialMethodTotal,
  FinancialMovement,
  FinancialMovementStatus,
  FinancialSummary,
} from "../types/financial.types";

export const financeTimeZone = "Africa/Porto-Novo";

const methodLabels: Record<string, string> = {
  especes: "Espèces",
  "mobile-money": "Mobile money",
  carte: "Carte",
  cheque: "Chèque",
};

export function financeMethodLabel(method: string): string {
  return methodLabels[method] ?? method;
}

export function financeDay(value: string | Date = new Date()): string {
  const date = typeof value === "string" ? new Date(value) : value;
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: financeTimeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  return `${parts.find((part) => part.type === "year")?.value}-${
    parts.find((part) => part.type === "month")?.value
  }-${parts.find((part) => part.type === "day")?.value}`;
}

export function financeMonthStart(day: string): string {
  return `${day.slice(0, 7)}-01`;
}

export function financeMonthEnd(day: string): string {
  const [year, month] = day.split("-").map(Number);
  const end = new Date(Date.UTC(year, month, 0, 12));
  return `${end.getUTCFullYear()}-${String(end.getUTCMonth() + 1).padStart(2, "0")}-${String(
    end.getUTCDate(),
  ).padStart(2, "0")}`;
}

export function formatFinanceDay(value: string | Date): string {
  const day =
    typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : financeDay(value);
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "UTC",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(`${day}T12:00:00.000Z`));
}

export function formatFinanceDateTime(value: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: financeTimeZone,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function paymentStatus(status: Payment["status"]): FinancialMovementStatus {
  if (status === "EN_ATTENTE" || status === "ECHOUEE") {
    return "EN_ATTENTE";
  }
  if (status === "REMBOURSEE") {
    return "REMBOURSE";
  }
  return "CONFIRME";
}

function isConfirmed(status: Payment["status"]): boolean {
  return status === "CONFIRME_CAISSE" || status === "CONFIRME_PROVIDER";
}

function paymentMovement(payment: Payment): FinancialMovement {
  const status = paymentStatus(payment.status);
  return {
    id: `PAY-${payment.id}`,
    kind: "ENCAISSEMENT",
    label: payment.orderLabel || "Encaissement",
    detail: `${payment.orderId} · ${financeMethodLabel(payment.method)}${
      payment.reference ? ` · réf. ${payment.reference}` : ""
    }`,
    amountCents: payment.amountCents,
    direction: status === "CONFIRME" ? "ENTREE" : "NEUTRE",
    status,
    at: payment.confirmedAt ?? payment.createdAt,
    method: payment.method,
    sourceId: payment.id,
    href: `/finances/paiements/${payment.id}`,
    origin: payment.id.startsWith("PAY-DEMO") ? "demo" : "local",
  };
}

function correctionMovement(correction: PaymentCorrection): FinancialMovement {
  return {
    id: `COR-${correction.id}`,
    kind: "CORRECTION",
    label:
      correction.kind === "ANNULATION"
        ? "Annulation de paiement"
        : "Remboursement de paiement",
    detail: `${correction.reason} · ${correction.author}`,
    amountCents: correction.amountCents,
    direction: "SORTIE",
    status: correction.kind === "ANNULATION" ? "ANNULE" : "REMBOURSE",
    at: correction.createdAt,
    method: "",
    sourceId: correction.id,
    href: `/finances/paiements/${correction.paymentId}`,
    origin: correction.id.includes("DEMO") ? "demo" : "local",
  };
}

function expenseMovement(expense: Expense): FinancialMovement {
  return {
    id: `DEP-${expense.id}`,
    kind: "DEPENSE",
    label: expense.label,
    detail: `${expenseCategoryLabels[expense.category]} · ${
      expenseMethodLabels[expense.method]
    }${expense.supplier ? ` · ${expense.supplier}` : ""}${
      expense.cancelReason ? ` · motif : ${expense.cancelReason}` : ""
    }`,
    amountCents: expense.amountCents,
    direction: expense.status === "ANNULEE" ? "NEUTRE" : "SORTIE",
    status: expense.status === "ANNULEE" ? "ANNULE" : "CONFIRME",
    at: expense.spentAt,
    method: expense.method,
    sourceId: expense.id,
    href: "/finances/depenses",
    origin: expense.origin,
  };
}

function cashDifferenceMovement(session: CashSession): FinancialMovement | null {
  if (session.status !== "CLOTUREE" || session.differenceCents === null) {
    return null;
  }
  if (session.differenceCents === 0) {
    return null;
  }
  const missing = session.differenceCents < 0;
  return {
    id: `CAISSE-${session.id}`,
    kind: "ECART_CAISSE",
    label: missing ? "Manquant de caisse" : "Excédent de caisse",
    detail: `${session.justification || "Écart constaté à la clôture"} · ${session.openedBy}`,
    amountCents: Math.abs(session.differenceCents),
    direction: missing ? "SORTIE" : "ENTREE",
    status: missing ? "ANNULE" : "CONFIRME",
    at: session.closedAt ?? session.openedAt,
    method: "especes",
    sourceId: session.id,
    href: "/finances/cloture",
    origin: session.id.includes("DEMO") ? "demo" : "local",
  };
}

export function buildFinancialMovements(input: FinancialHistoryInput): FinancialMovement[] {
  const movements = [
    ...input.payments.map(paymentMovement),
    ...input.corrections.map(correctionMovement),
    ...input.expenses.map(expenseMovement),
    ...input.cashSessions
      .map(cashDifferenceMovement)
      .filter((movement): movement is FinancialMovement => movement !== null),
  ];
  return movements.sort((left, right) => right.at.localeCompare(left.at));
}

export function movementsBetween(
  movements: readonly FinancialMovement[],
  from: string,
  to: string,
): FinancialMovement[] {
  return movements.filter((movement) => {
    const day = financeDay(movement.at);
    return day >= from && day <= to;
  });
}

export function financialSummary(input: FinancialHistoryInput): FinancialSummary {
  const confirmedIncomeCents = input.payments
    .filter((payment) => isConfirmed(payment.status))
    .reduce((total, payment) => total + payment.amountCents, 0);
  const pendingCents = input.payments
    .filter((payment) => !isConfirmed(payment.status) && payment.status !== "REMBOURSEE")
    .reduce((total, payment) => total + payment.amountCents, 0);
  const correctionCents = input.corrections.reduce(
    (total, correction) => total + correction.amountCents,
    0,
  );
  const activeExpenses = input.expenses.filter((expense) => expense.status === "ENREGISTREE");
  const cancelledExpenses = input.expenses.filter((expense) => expense.status === "ANNULEE");
  const expenseCents = activeExpenses.reduce((total, expense) => total + expense.amountCents, 0);
  const cancelledExpenseCents = cancelledExpenses.reduce(
    (total, expense) => total + expense.amountCents,
    0,
  );
  const cashDifferenceCents = input.cashSessions.reduce(
    (total, session) =>
      session.status === "CLOTUREE" && session.differenceCents !== null
        ? total + session.differenceCents
        : total,
    0,
  );

  const methods = new Map<string, FinancialMethodTotal>();
  input.payments.forEach((payment) => {
    const current = methods.get(payment.method) ?? {
      method: payment.method,
      label: financeMethodLabel(payment.method),
      confirmedCents: 0,
      pendingCents: 0,
      count: 0,
    };
    current.count += 1;
    if (isConfirmed(payment.status)) {
      current.confirmedCents += payment.amountCents;
    } else if (payment.status !== "REMBOURSEE") {
      current.pendingCents += payment.amountCents;
    }
    methods.set(payment.method, current);
  });

  return {
    confirmedIncomeCents,
    pendingCents,
    expenseCents,
    cancelledExpenseCents,
    correctionCents,
    cashDifferenceCents,
    netCents: confirmedIncomeCents - correctionCents - expenseCents + cashDifferenceCents,
    byMethod: [...methods.values()].sort(
      (left, right) => right.confirmedCents - left.confirmedCents,
    ),
  };
}

export function movementStatusLabel(status: FinancialMovementStatus): string {
  const labels: Record<FinancialMovementStatus, string> = {
    CONFIRME: "Confirmé",
    EN_ATTENTE: "En attente",
    ANNULE: "Annulé",
    REMBOURSE: "Remboursé",
  };
  return labels[status];
}

export function movementKindLabel(kind: FinancialMovement["kind"]): string {
  const labels: Record<FinancialMovement["kind"], string> = {
    ENCAISSEMENT: "Encaissement",
    CORRECTION: "Correction",
    DEPENSE: "Dépense",
    ECART_CAISSE: "Écart de caisse",
  };
  return labels[kind];
}

export function movementDirectionLabel(direction: FinancialMovement["direction"]): string {
  const labels: Record<FinancialMovement["direction"], string> = {
    ENTREE: "Entrée",
    SORTIE: "Sortie",
    NEUTRE: "Sans effet",
  };
  return labels[direction];
}

function csvCell(value: string | number): string {
  const text = String(value).replace(/"/g, '""');
  return /[";\n]/.test(text) ? `"${text}"` : text;
}

export function financialMovementsToCsv(movements: readonly FinancialMovement[]): string {
  const header = [
    "Date",
    "Heure",
    "Type",
    "Libellé",
    "Détail",
    "Sens",
    "Montant FCFA",
    "Statut",
    "Origine",
    "Référence",
  ];
  const rows = movements.map((movement) => {
    const day = formatFinanceDay(financeDay(movement.at));
    const time = new Intl.DateTimeFormat("fr-FR", {
      timeZone: financeTimeZone,
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(movement.at));
    return [
      day,
      time,
      movementKindLabel(movement.kind),
      movement.label,
      movement.detail,
      movementDirectionLabel(movement.direction),
      movement.amountCents,
      movementStatusLabel(movement.status),
      movement.origin,
      movement.sourceId,
    ]
      .map(csvCell)
      .join(";");
  });
  return [header.join(";"), ...rows].join("\r\n");
}
