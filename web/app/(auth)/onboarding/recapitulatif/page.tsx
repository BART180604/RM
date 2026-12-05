import type { Metadata } from "next";
import { OnboardingShell } from "@features/onboarding/components/onboarding-shell";
import { OnboardingSummary } from "@features/onboarding/components/onboarding-summary";

export const metadata: Metadata = {
  title: "Fin de configuration — RestauManager",
};

export default function OnboardingSummaryPage() {
  return (
    <OnboardingShell
      step={7}
      title="Tout est prêt pour un premier service."
      description="Vérifiez les choix, corrigez ce qui doit l'être, puis terminez la configuration sur cet appareil."
    >
      <OnboardingSummary />
    </OnboardingShell>
  );
}
