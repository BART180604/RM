import type { Metadata } from "next";
import { OnboardingMenuForm } from "@features/onboarding/components/onboarding-menu-form";
import { OnboardingShell } from "@features/onboarding/components/onboarding-shell";

export const metadata: Metadata = {
  title: "Premiers plats — RestauManager",
};

export default function OnboardingMenuPage() {
  return (
    <OnboardingShell
      step={4}
      title="Ajoutez un premier plat, sans tout configurer."
      description="Un nom, une catégorie et un prix entier suffisent. Les descriptions, options et photos viendront plus tard."
    >
      <OnboardingMenuForm />
    </OnboardingShell>
  );
}
