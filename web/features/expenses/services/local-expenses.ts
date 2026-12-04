import type { Expense } from "../types/expenses.types";

export const expensesStorageKey = "restaumanager.expenses.v1";
export const expensesUpdatedEvent = "restaumanager:expenses-updated";

function isExpense(value: unknown): value is Expense {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const expense = value as Partial<Expense>;
  return (
    typeof expense.id === "string" &&
    typeof expense.label === "string" &&
    typeof expense.category === "string" &&
    typeof expense.amountCents === "number" &&
    expense.currency === "XOF" &&
    typeof expense.spentAt === "string" &&
    typeof expense.status === "string" &&
    typeof expense.createdAt === "string" &&
    Array.isArray(expense.history)
  );
}

export function parseExpenses(raw: string | null): Expense[] {
  if (!raw) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isExpense) : [];
  } catch {
    return [];
  }
}

export function readExpenses(): Expense[] {
  return parseExpenses(window.localStorage.getItem(expensesStorageKey));
}

export function saveExpense(expense: Expense): Expense[] {
  const expenses = [
    expense,
    ...readExpenses().filter((item) => item.id !== expense.id),
  ].slice(0, 240);
  window.localStorage.setItem(expensesStorageKey, JSON.stringify(expenses));
  window.dispatchEvent(new Event(expensesUpdatedEvent));
  return expenses;
}

export function findLocalExpense(id: string): Expense | undefined {
  return readExpenses().find((expense) => expense.id === id);
}
