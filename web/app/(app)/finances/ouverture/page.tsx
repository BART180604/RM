import type { Metadata } from "next";
import { CashSessionOpenForm } from "@/features/cash/components/cash-session-open-form";

export const metadata: Metadata = {
  title: "Ouverture de caisse",
  description: "Enregistrer le fond initial et l’opérateur de la session.",
};

export default function CashOpeningPage() {
  return <CashSessionOpenForm />;
}
