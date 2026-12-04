import { formatXofAmount } from "@/shared/utils/formatPrice";
import type {
  Expense,
  ExpenseCategory,
  ExpenseDraftInput,
  ExpenseErrors,
  ExpensePaymentMethod,
  ExpenseTotals,
} from "../types/expenses.types";

export const expensesTimeZone = "Africa/Porto-Novo";
export const maxExpenseCents = 100_000_000;

export const expenseCategoryLabels: Record<ExpenseCategory, string> = {
  ACHATS: "Achats et matières",
  SALAIRES: "Salaires et journaliers",
  LOYER: "Loyer",
  ENERGIE: "Énergie et eau",
  TRANSPORT: "Transport et carburant",
  ENTRETIEN: "Entretien et réparation",
  AUTRE: "Autre dépense",
};

export const expenseMethodLabels: Record<ExpensePaymentMethod, string> = {
  especes: "Espèces",
  "mobile-money": "Mobile money",
  carte: "Carte bancaire",
  cheque: "Chèque",
  credit: "À crédit / fournisseur",
};

export const expenseCategories = Object.keys(expenseCategoryLabels) as ExpenseCategory[];
export const expenseMethods = Object.keys(expenseMethodLabels) as ExpensePaymentMethod[];

function dateParts(value: string | Date): Record<string, string> {
  const date = typeof value === "string" ? new Date(value) : value;
  const formatted = new Intl.DateTimeFormat("en-GB", {
    timeZone: expensesTimeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  return Object.fromEntries(formatted.map((part) => [part.type, part.value]));
}

export function expenseServiceDate(value: string | Date = new Date()): string {
  const parts = dateParts(value);
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function buildSpentAt(date: string): string {
  return new Date(`${date}T12:00:00.000+01:00`).toISOString();
}

export function formatExpenseDay(value: string | Date): string {
  const day = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : expenseServiceDate(value);
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "UTC",
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(`${day}T12:00:00.000Z`));
}

export function formatExpenseAmount(expense: Pick<Expense, "amountCents" | "currency">): string {
  return formatXofAmount(expense.amountCents, expense.currency);
}

export function validateExpenseDraft(input: ExpenseDraftInput, now: Date = new Date()): ExpenseErrors {
  const errors: ExpenseErrors = {};
  if (input.label.trim().length < 2) {
    errors.label = "Indiquez un libellé d'au moins deux caractères.";
  }
  if (!expenseCategories.includes(input.category)) {
    errors.category = "Choisissez une catégorie connue.";
  }
  const raw = input.amount.replace(/\s/g, "");
  if (!/^\d+$/.test(raw)) {
    errors.amount = "Saisissez un montant entier en francs CFA, sans décimale.";
  } else {
    const amount = Number(raw);
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      errors.amount = "Le montant doit être un entier strictement positif.";
    } else if (amount > maxExpenseCents) {
      errors.amount = "Ce montant dépasse le plafond de cet aperçu. Vérifiez la saisie.";
    }
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
    errors.date = "Choisissez une date valide.";
  } else if (Number.isNaN(new Date(`${input.date}T12:00:00.000Z`).getTime())) {
    errors.date = "Cette date n'est pas valide.";
  } else if (input.date > expenseServiceDate(now)) {
    errors.date = "Une dépense se saisit une fois engagée, pas dans le futur.";
  }
  if (!expenseMethods.includes(input.method)) {
    errors.method = "Choisissez un moyen de règlement connu.";
  }
  if (input.supplier.trim().length > 120) {
    errors.supplier = "Le fournisseur est limité à 120 caractères.";
  }
  if (input.note.trim().length > 500) {
    errors.note = "La note est limitée à 500 caractères.";
  }
  return errors;
}

export function hasExpenseErrors(errors: ExpenseErrors): boolean {
  return Object.keys(errors).length > 0;
}

let fallbackCounter = 0;

function eventId(expenseId: string, type: string): string {
  fallbackCounter += 1;
  return `${expenseId}-${type}-${Date.now()}-${fallbackCounter}`;
}

export function createExpense({
  input,
  id,
  author,
  now,
}: {
  input: ExpenseDraftInput;
  id: string;
  author: string;
  now: Date;
}): Expense {
  const errors = validateExpenseDraft(input, now);
  if (hasExpenseErrors(errors)) {
    throw new Error(Object.values(errors)[0] ?? "La dépense n'a pas pu être enregistrée.");
  }
  const at = now.toISOString();
  const amountCents = Number(input.amount.replace(/\s/g, ""));
  return {
    id,
    label: input.label.trim(),
    category: input.category,
    amountCents,
    currency: "XOF",
    spentAt: buildSpentAt(input.date),
    supplier: input.supplier.trim(),
    method: input.method,
    note: input.note.trim(),
    status: "ENREGISTREE",
    createdAt: at,
    cancelledAt: null,
    cancelReason: null,
    origin: "local",
    history: [
      {
        id: eventId(id, "CREATION"),
        type: "CREATION",
        label: "Dépense enregistrée",
        detail: `${formatExpenseDay(input.date)} · ${expenseCategoryLabels[input.category]} · ${formatXofAmount(amountCents)}.`,
        author: author.trim() || "Propriétaire",
        at,
      },
    ],
  };
}

export function cancelExpense({
  expense,
  reason,
  author,
  now,
}: {
  expense: Expense;
  reason: string;
  author: string;
  now: Date;
}): Expense {
  const trimmed = reason.trim();
  if (expense.status === "ANNULEE") {
    throw new Error("Cette dépense est déjà annulée.");
  }
  if (trimmed.length < 3) {
    throw new Error("Indiquez un motif d'annulation d'au moins trois caractères.");
  }
  const at = now.toISOString();
  return {
    ...expense,
    status: "ANNULEE",
    cancelledAt: at,
    cancelReason: trimmed,
    history: [
      {
        id: eventId(expense.id, "ANNULATION"),
        type: "ANNULATION",
        label: "Dépense annulée",
        detail: `${trimmed} · la ligne d'origine reste conservée.`,
        author: author.trim() || "Propriétaire",
        at,
      },
      ...expense.history,
    ],
  };
}

export function expenseTotals(expenses: readonly Expense[]): ExpenseTotals {
  const byCategory = Object.fromEntries(
    expenseCategories.map((category) => [category, 0]),
  ) as Record<ExpenseCategory, number>;
  return expenses.reduce<ExpenseTotals>(
    (totals, expense) => {
      if (expense.status === "ANNULEE") {
        return totals;
      }
      totals.count += 1;
      totals.totalCents += expense.amountCents;
      byCategory[expense.category] += expense.amountCents;
      return totals;
    },
    { count: 0, totalCents: 0, byCategory },
  );
}

export function expensesForDay(expenses: readonly Expense[], day: string): Expense[] {
  return expenses
    .filter((expense) => expenseServiceDate(expense.spentAt) === day)
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt));
}

export function expensesBetween(
  expenses: readonly Expense[],
  from: string,
  to: string,
): Expense[] {
  return expenses.filter((expense) => {
    const day = expenseServiceDate(expense.spentAt);
    return day >= from && day <= to;
  });
}

function csvCell(value: string | number): string {
  const text = String(value).replace(/"/g, '""');
  return /[";\n]/.test(text) ? `"${text}"` : text;
}

export function expensesToCsv(expenses: readonly Expense[]): string {
  const header = [
    "Date",
    "Libellé",
    "Catégorie",
    "Montant FCFA",
    "Fournisseur",
    "Règlement",
    "Statut",
    "Motif d'annulation",
    "Origine",
    "Référence",
  ];
  const rows = expenses.map((expense) =>
    [
      formatExpenseDay(expense.spentAt),
      expense.label,
      expenseCategoryLabels[expense.category],
      expense.amountCents,
      expense.supplier,
      expenseMethodLabels[expense.method],
      expense.status === "ANNULEE" ? "Annulée" : "Enregistrée",
      expense.cancelReason ?? "",
      expense.origin,
      expense.id,
    ]
      .map(csvCell)
      .join(";"),
  );
  return [header.join(";"), ...rows].join("\r\n");
}
