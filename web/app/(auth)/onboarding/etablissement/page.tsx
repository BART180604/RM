import type { Metadata } from "next";
import { AuthShell } from "@/shared/components/auth-shell";
import { OnboardingEstablishmentForm } from "@features/identity/components/onboarding-establishment-form";

export const metadata: Metadata = {
  title: "Établissement — RestauManager",
};

export default function OnboardingEstablishmentPage() {
  return (
    <AuthShell
      eyebrow="Configuration · étape 2 sur 2"
      title="Parlez-nous de votre établissement."
      description="Le nécessaire pour afficher les bons montants et les bons horaires. Le reste pourra être complété plus tard."
    >
      <OnboardingEstablishmentForm />
    </AuthShell>
  );
}
