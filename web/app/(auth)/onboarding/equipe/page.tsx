import type { Metadata } from "next";
import { OnboardingShell } from "@features/onboarding/components/onboarding-shell";
import { OnboardingTeamForm } from "@features/onboarding/components/onboarding-team-form";

export const metadata: Metadata = {
  title: "Équipe — RestauManager",
};

export default function OnboardingTeamPage() {
  return (
    <OnboardingShell
      step={6}
      title="Inviter un collaborateur est facultatif."
      description="Si vous travaillez seul, passez cette étape. Sinon, préparez une adresse : aucune invitation ne sera envoyée dans cet aperçu."
    >
      <OnboardingTeamForm />
    </OnboardingShell>
  );
}
