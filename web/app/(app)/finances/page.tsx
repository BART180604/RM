import type { Metadata } from "next";
import { CashRegisterOverview } from "@/features/payments/components/cash-register-overview";

export const metadata: Metadata = {
  title: "Encaissement",
  description: "Suivi des paiements et des soldes par commande.",
};

export default function FinancesPage() {
  return <CashRegisterOverview />;
}
