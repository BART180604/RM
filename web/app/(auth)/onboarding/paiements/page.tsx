import type { Metadata } from "next";
import { OnboardingPaymentForm } from "@features/onboarding/components/onboarding-payment-form";
import { OnboardingShell } from "@features/onboarding/components/onboarding-shell";

export const metadata: Metadata = {
  title: "Moyens de paiement — RestauManager",
};

export default function OnboardingPaymentPage() {
  return (
    <OnboardingShell
      step={5}
      title="Quels paiements acceptez-vous réellement ?"
      description="Choisissez uniquement les moyens déjà utilisés. Un paiement électronique ne sera confirmé qu'après vérification du prestataire."
    >
      <OnboardingPaymentForm />
    </OnboardingShell>
  );
}
