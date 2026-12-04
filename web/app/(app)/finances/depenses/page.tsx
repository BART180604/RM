import type { Metadata } from "next";
import { ExpensesOverview } from "@/features/expenses";

export const metadata: Metadata = {
  title: "Dépenses",
  description: "Sorties enregistrées et annulations tracées.",
};

export default function ExpensesPage() {
  return <ExpensesOverview />;
}
