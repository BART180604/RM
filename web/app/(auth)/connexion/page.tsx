import type { Metadata } from "next";
import { AuthShell } from "@/shared/components/auth-shell";
import { LoginForm } from "@features/identity/components/login-form";

export const metadata: Metadata = {
  title: "Connexion — RestauManager",
};

export default function LoginPage() {
  return (
    <AuthShell
      eyebrow="Accès à l'espace de gestion"
      title="Reprenez le fil du service."
      description="Connectez-vous pour retrouver vos commandes, votre production et votre caisse."
    >
      <LoginForm />
    </AuthShell>
  );
}
