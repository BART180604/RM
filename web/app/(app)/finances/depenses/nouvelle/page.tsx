import type { Metadata } from "next";
import { ExpenseForm } from "@/features/expenses";

export const metadata: Metadata = {
  title: "Nouvelle dépense",
  description: "Enregistrer une sortie avec catégorie, date et moyen de règlement.",
};

export default function NewExpensePage() {
  return <ExpenseForm />;
}
