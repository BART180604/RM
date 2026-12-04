import type { Metadata } from "next";
import { FinancialHistory } from "@/features/analytics/components/financial-history";

export const metadata: Metadata = {
  title: "Historique financier",
  description: "Encaissements, corrections, dépenses et écarts de caisse.",
};

export default function FinancialHistoryPage() {
  return <FinancialHistory />;
}
