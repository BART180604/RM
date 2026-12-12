import type { Metadata } from "next";
import Link from "next/link";
import { AuthPageShell } from "@features/identity/components/auth-page-shell";
import { SignupForm } from "@features/identity/components/signup-form";

export const metadata: Metadata = {
  title: "Inscription",
};

export default function SignupPage() {
  return (
    <AuthPageShell
      title="Ouvrez votre espace"
      subtitle="Quelques informations suffisent pour créer l'espace de votre restaurant."
      footer={
        <p className="login-switch">
          Déjà un espace ? <Link href="/connexion">Se connecter</Link>
        </p>
      }
    >
      <SignupForm />
    </AuthPageShell>
  );
}
