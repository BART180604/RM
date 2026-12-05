"use client";

import "./globals.css";

export default function GlobalError({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <html lang="fr">
      <body className="min-h-screen bg-canvas text-ink antialiased">
        <title>Erreur — RestauManager</title>
        <main className="mx-auto flex min-h-screen w-full max-w-2xl flex-col justify-center px-4 py-12">
          <div className="rounded-card border border-border bg-surface p-6 shadow-card sm:p-10">
            <p className="eyebrow text-brand">Erreur inattendue</p>
            <h1 className="mt-2 font-display text-3xl leading-tight text-ink">
              L&apos;application n&apos;a pas pu démarrer.
            </h1>
            <p className="mt-3 text-sm leading-6 text-ink-soft">
              Aucun paiement n&apos;a été déclaré et aucune donnée n&apos;a été envoyée. Vous
              pouvez réessayer de charger l&apos;aperçu.
            </p>
            <button
              type="button"
              onClick={() => retry()}
              className="mt-7 inline-flex min-h-12 items-center justify-center rounded-pill bg-brand px-6 text-base font-semibold text-white transition-colors hover:bg-brand-strong"
            >
              Réessayer
            </button>
            <p className="mt-8 border-t border-border pt-4 text-xs text-ink-soft">
              Aperçu local · données fictives · aucune donnée envoyée
            </p>
          </div>
        </main>
      </body>
    </html>
  );
}
