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
      title="L'écran n'a pas pu s'afficher."
      description="Le travail déjà enregistré dans ce navigateur reste intact. Vous pouvez réessayer, ou revenir à la présentation pour reprendre le parcours."
      actions={
        <>
          <Button onClick={() => retry()} size="lg">
            Réessayer
          </Button>
          <Link
            href="/"
            className="inline-flex min-h-12 items-center justify-center rounded-pill border border-border bg-surface px-6 text-base font-semibold text-ink transition-colors hover:bg-surface-muted"
          >
            Retour à la présentation
          </Link>
        </>
      }
    />
  );
}
