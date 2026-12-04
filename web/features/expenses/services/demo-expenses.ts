import { buildSpentAt, expenseServiceDate } from "./expense-rules";
import type { Expense } from "../types/expenses.types";

function demoExpense(
  id: string,
  label: string,
  category: Expense["category"],
  amountCents: number,
  day: string,
  supplier: string,
  method: Expense["method"],
  note: string,
  createdAt: string,
): Expense {
  return {
    id,
    label,
    category,
    amountCents,
    currency: "XOF",
    spentAt: buildSpentAt(day),
    supplier,
    method,
    note,
    status: "ENREGISTREE",
    createdAt,
    cancelledAt: null,
    cancelReason: null,
    origin: "demo",
    history: [
      {
        id: `${id}-history`,
        type: "CREATION",
        label: "Dépense de démonstration",
        detail: "Donnée fictive : aucune sortie de caisse réelle.",
        author: "Démonstration",
        at: createdAt,
      },
    ],
  };
}

export function demoExpenses(now: Date = new Date()): Expense[] {
  const today = expenseServiceDate(now);
  const yesterday = expenseServiceDate(new Date(now.getTime() - 24 * 60 * 60_000));
  return [
    demoExpense(
      "DEP-DEMO-01",
      "Achat de poulet et de riz",
      "ACHATS",
      42_500,
      today,
      "Marché de Dantokpa",
      "especes",
      "Facture de démonstration, sans valeur comptable.",
      new Date(now.getTime() - 3 * 60 * 60_000).toISOString(),
    ),
    demoExpense(
      "DEP-DEMO-02",
      "Bouteille de gaz",
      "ENERGIE",
      8_000,
      today,
      "Dépôt du quartier",
      "mobile-money",
      "Exemple de dépense réglée par mobile money.",
      new Date(now.getTime() - 90 * 60_000).toISOString(),
    ),
    demoExpense(
      "DEP-DEMO-03",
      "Transport des livraisons",
      "TRANSPORT",
      5_500,
      yesterday,
      "Zémidjan partenaire",
      "especes",
      "Donnée fictive de démonstration.",
      new Date(now.getTime() - 26 * 60 * 60_000).toISOString(),
    ),
  ];
}
