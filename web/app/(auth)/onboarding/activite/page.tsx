import type { Metadata } from "next";
import { OnboardingActivityForm } from "@features/onboarding/components/onboarding-activity-form";
import { OnboardingShell } from "@features/onboarding/components/onboarding-shell";

export const metadata: Metadata = {
  title: "Activité — RestauManager",
};

export default function OnboardingActivityPage() {
  return (
    <OnboardingShell
      step={3}
      title="Comment votre service fonctionne-t-il ?"
      description="Les canaux choisis ici guident les écrans de commande, de livraison et de table. Ils restent modifiables."
    >
      <OnboardingActivityForm />
    </OnboardingShell>
  );
}
