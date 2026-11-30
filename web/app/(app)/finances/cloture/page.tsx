import type { Metadata } from "next";
import { CashSessionCloseForm } from "@/features/cash/components/cash-session-close-form";

export const metadata: Metadata = {
  title: "Clôture de caisse",
  description: "Comparer le comptage au solde théorique et conserver les mouvements.",
};

export default function CashClosingPage() {
  return <CashSessionCloseForm />;
}
