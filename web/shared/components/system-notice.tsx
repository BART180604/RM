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
      <div className="ticker justify-center text-center">
        <span>RestauManager</span>
        <span aria-hidden="true">·</span>
        <span>Information de service</span>
      </div>
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-4xl flex-col px-4 py-6 sm:px-6">
        <Link
          href="/"
          className="page-reveal__item flex min-h-11 w-fit items-center gap-2.5"
          style={{ animationDelay: "40ms" }}
          aria-label="RestauManager, retour à l'accueil"
        >
          <span className="flex h-10 w-10 -rotate-3 items-center justify-center rounded-[0.35rem] border-2 border-ink bg-brand text-white shadow-[3px_3px_0_var(--sun-soft)]">
            <span className="font-display text-lg leading-none">R</span>
          </span>
          <span className="flex flex-col">
            <span className="font-display text-lg leading-tight text-ink">RestauManager</span>
            <span className="text-[0.68rem] font-bold uppercase tracking-[0.16em] text-brand">
              Le service, sans le flou
            </span>
          </span>
        </Link>

        <main className="flex flex-1 items-center py-8">
          <div className="service-card w-full p-6 sm:p-10 page-reveal__item" style={{ animationDelay: "100ms" }}>
            <p className="stamp text-brand page-reveal__item" style={{ animationDelay: "160ms" }}>{code}</p>
            <h1 className="mt-4 font-display text-4xl leading-[0.98] text-ink sm:text-5xl page-reveal__item" style={{ animationDelay: "220ms" }}>
              {title}
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-ink-soft page-reveal__item" style={{ animationDelay: "280ms" }}>{description}</p>
            {actions ? (
              <div className="mt-7 flex flex-wrap gap-3 page-reveal__item" style={{ animationDelay: "340ms" }}>
                {actions}
              </div>
            ) : null}
            <p className="mt-8 border-t border-ink/15 pt-4 text-[0.68rem] font-bold uppercase tracking-[0.12em] text-ink-soft page-reveal__item" style={{ animationDelay: "400ms" }}>
              Les informations enregistrées restent sur cet appareil.
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}
