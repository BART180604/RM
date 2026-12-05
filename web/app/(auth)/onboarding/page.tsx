import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/shared/components/auth-shell";
import { OnboardingModeForm } from "@features/identity/components/onboarding-mode-form";

export const metadata: Metadata = {
  title: "Configuration — RestauManager",
};

export default function OnboardingModePage() {
  return (
    <AuthShell
      eyebrow="Configuration · étape 1 sur 7"
      title="Comment souhaitez-vous travailler ?"
      description="Une question simple pour adapter les écrans. Vous pourrez changer ce choix plus tard."
    >
      <OnboardingModeForm />
      <Link
        href="/connexion"
        className="mt-5 inline-flex min-h-11 items-center justify-center text-sm font-semibold text-ink-soft underline decoration-border underline-offset-4"
      >
        Revenir à la connexion
      </Link>
    </AuthShell>
  );
}
