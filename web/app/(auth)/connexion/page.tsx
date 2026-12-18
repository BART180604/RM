import type { Metadata } from "next";
import Link from "next/link";
import { AuthPageShell } from "@features/identity/components/auth-page-shell";
import { LoginForm } from "@features/identity/components/login-form";

export const metadata: Metadata = {
  title: "Connexion",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ suite?: string }>;
}) {
  const { suite } = await searchParams;
  return (
    <AuthPageShell
      title="Bon retour parmi nous"
      subtitle="Connectez-vous pour gérer votre restaurant en toute simplicité."
      curtain
      footer={
        <p className="login-switch">
          Pas encore d&apos;espace ?{" "}
          <Link href="/inscription">Créer un restaurant</Link>
        </p>
      }
    >
      <LoginForm nextPath={suite ?? null} />
    </AuthPageShell>
  );
}
