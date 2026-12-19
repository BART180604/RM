"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Button } from "@/shared/components/ui";

export default function SiteError({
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
    <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col justify-center px-6 py-16">
      <p className="eyebrow text-brand">Site du restaurant</p>
      <h1 className="mt-4 font-display text-4xl leading-[1.02] text-ink sm:text-6xl">
        Cette page n&apos;a pas pu s&apos;afficher.
      </h1>
      <p className="mt-5 max-w-xl text-sm leading-7 text-ink-soft">
        Le site réessaie sans exposer de brouillon ni les données d&apos;un autre restaurant.
        Aucune commande n&apos;a été créée par cette erreur.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button onClick={() => retry()} size="lg">
          Réessayer
        </Button>
        <Link
          href="/"
          className="inline-flex min-h-12 items-center rounded-pill border border-ink/20 bg-surface px-6 shadow-soft text-base font-semibold text-ink transition-colors hover:bg-sun-soft"
        >
          Retour à l&apos;accueil
        </Link>
      </div>
    </div>
  );
}
