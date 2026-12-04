import type { Metadata } from "next";
import { PaymentSettingsForm } from "@/features/settings";

export const metadata: Metadata = {
  title: "Moyens de paiement",
};

export default function PaymentSettingsPage() {
  return <PaymentSettingsForm />;
}
