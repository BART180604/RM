export type ExpenseCategory =
  | "ACHATS"
  | "SALAIRES"
  | "LOYER"
  | "ENERGIE"
  | "TRANSPORT"
  | "ENTRETIEN"
  | "AUTRE";

export type ExpensePaymentMethod = "especes" | "mobile-money" | "carte" | "cheque" | "credit";

export type ExpenseStatus = "ENREGISTREE" | "ANNULEE";

export type ExpenseEventType = "CREATION" | "ANNULATION";

export type ExpenseEvent = {
  id: string;
  type: ExpenseEventType;
  label: string;
  detail: string;
  author: string;
  at: string;
};

export type Expense = {
  id: string;
  label: string;
  category: ExpenseCategory;
  amountCents: number;
  currency: "XOF";
  spentAt: string;
  supplier: string;
  method: ExpensePaymentMethod;
  note: string;
  status: ExpenseStatus;
  createdAt: string;
  cancelledAt: string | null;
  cancelReason: string | null;
  origin: "demo" | "local";
  history: ExpenseEvent[];
};

export type ExpenseDraftInput = {
  label: string;
  category: ExpenseCategory;
  amount: string;
  date: string;
  supplier: string;
  method: ExpensePaymentMethod;
  note: string;
};

export type ExpenseErrors = Partial<Record<keyof ExpenseDraftInput | "form", string>>;

export type ExpenseTotals = {
  count: number;
  totalCents: number;
  byCategory: Record<ExpenseCategory, number>;
};
