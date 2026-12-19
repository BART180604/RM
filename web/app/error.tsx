"use client";

import Link from "next/link";
import { useEffect } from "react";
import { SystemNotice } from "@/shared/components/system-notice";
import { Button } from "@/shared/components/ui";

export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <SystemNotice
      code="Erreur inattendue"
      title="Oups. L'écran a calé."
      description="Le travail déjà enregistré sur cet appareil reste intact. Réessayez, ou revenez à l'accueil pour reprendre le parcours."
      actions={
        <>
          <Button onClick={() => retry()} size="lg">
            Réessayer
          </Button>
          <Link
            href="/"
            className="inline-flex min-h-12 items-center justify-center rounded-pill border border-ink/20 bg-surface px-6 shadow-soft text-base font-semibold text-ink transition-colors hover:bg-sun-soft"
          >
            Retour à l&apos;accueil
          </Link>
        </>
      }
    />
  );
}
