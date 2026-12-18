import type { Metadata } from "next";
import Link from "next/link";
import { AuthPageShell } from "@features/identity/components/auth-page-shell";
import { ActivationForm } from "@features/identity/components/activation-form";

export const metadata: Metadata = {
  title: "Activation",
};

export default async function ActivationPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return (
    <AuthPageShell
      title="Activez votre accès"
      subtitle="Choisissez votre mot de passe pour rejoindre l'équipe."
      footer={
        <p className="login-switch">
          Déjà activé ? <Link href="/connexion">Se connecter</Link>
        </p>
      }
    >
      {token ? (
        <ActivationForm token={token} />
      ) : (
        <p role="alert" className="login-error-summary">
          Ce lien d&apos;activation est incomplet. Demandez une nouvelle invitation à votre
          responsable.
        </p>
      )}
    </AuthPageShell>
  );
}
