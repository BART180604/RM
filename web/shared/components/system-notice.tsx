import Link from "next/link";
import type { ReactNode } from "react";

export function SystemNotice({
  code,
  title,
  description,
  actions,
}: {
  code: string;
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-canvas">
      <div className="mx-auto flex min-h-screen w-full max-w-4xl flex-col px-4 py-6 sm:px-6">
        <Link
          href="/"
          className="flex min-h-11 w-fit items-center gap-2.5"
          aria-label="RestauManager, retour à la présentation"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-forest text-white">
            <span className="font-display text-lg leading-none">R</span>
          </span>
          <span className="flex flex-col">
            <span className="font-display text-lg leading-tight text-ink">RestauManager</span>
            <span className="eyebrow text-brand">Aperçu local</span>
          </span>
        </Link>

        <main className="flex flex-1 items-center py-8">
          <div className="w-full rounded-card border border-border bg-surface p-6 shadow-card sm:p-10">
            <p className="eyebrow text-brand">{code}</p>
            <h1 className="mt-2 font-display text-3xl leading-tight text-ink sm:text-4xl">
              {title}
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-ink-soft">{description}</p>
            {actions ? <div className="mt-7 flex flex-wrap gap-3">{actions}</div> : null}
            <p className="mt-8 border-t border-border pt-4 text-xs text-ink-soft">
              Aperçu local · données fictives · aucune donnée envoyée
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}
