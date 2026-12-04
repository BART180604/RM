import type { Metadata } from "next";
import { FinancialReport } from "@/features/analytics/components/financial-report";

export const metadata: Metadata = {
  title: "Rapport financier",
  description: "Synthèse d'une période, hors comptabilité officielle.",
};

export default function FinancialReportPage() {
  return <FinancialReport />;
}
