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
          <div className="service-card p-6 sm:p-10 page-reveal__item" style={{ animationDelay: "100ms" }}>
            <p className="stamp text-brand page-reveal__item" style={{ animationDelay: "160ms" }}>Erreur inattendue</p>
            <h1 className="mt-4 font-display text-4xl leading-[0.98] text-ink page-reveal__item" style={{ animationDelay: "220ms" }}>
              Le service n&apos;a pas pu démarrer.
            </h1>
            <p className="mt-3 text-sm leading-6 text-ink-soft page-reveal__item" style={{ animationDelay: "280ms" }}>
              Rien n&apos;a été envoyé ni facturé. Vous pouvez réessayer de charger cette page.
            </p>
            <button
              type="button"
              onClick={() => retry()}
              className="mt-7 inline-flex min-h-12 items-center justify-center rounded-pill bg-brand px-6 text-base font-semibold text-white transition-colors hover:bg-brand-strong page-reveal__item"
              style={{ animationDelay: "340ms" }}
            >
              Réessayer
            </button>
            <p className="mt-8 border-t border-ink/15 pt-4 text-[0.68rem] font-bold uppercase tracking-[0.12em] text-ink-soft page-reveal__item" style={{ animationDelay: "400ms" }}>
              Les informations enregistrées restent sur cet appareil.
            </p>
          </div>
        </main>
      </body>
    </html>
  );
}
