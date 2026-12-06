import type { ReactNode } from "react";
import { FoodFrame } from "./ui/food-frame";

export function AuthShell({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-canvas">
      <div className="ticker justify-center text-center">
        <span>RestauManager</span>
        <span aria-hidden="true">·</span>
        <span>Espace de gestion</span>
      </div>
      <div className="mx-auto grid min-h-[calc(100vh-2.6rem)] w-full max-w-6xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-12 lg:px-8 lg:py-12">
        <div className="flex flex-col justify-center">
          <div className="mb-8 flex items-center gap-3 lg:hidden page-reveal__item" style={{ animationDelay: "40ms" }}>
            <span className="flex h-11 w-11 -rotate-3 items-center justify-center rounded-[0.35rem] border-2 border-ink bg-brand text-white shadow-[3px_3px_0_var(--sun-soft)]">
              <span className="font-display text-xl leading-none">R</span>
            </span>
            <span className="font-display text-xl text-ink">RestauManager</span>
          </div>
          <div className="mx-auto w-full max-w-md rounded-[0.35rem] border-[1.5px] border-ink bg-surface p-6 shadow-[8px_8px_0_var(--sage-pale)] sm:p-8 page-reveal__item" style={{ animationDelay: "80ms" }}>
            <p className="eyebrow mb-2 text-brand page-reveal__item" style={{ animationDelay: "120ms" }}>{eyebrow}</p>
            <h1 className="font-display text-3xl leading-[1.02] text-ink sm:text-4xl page-reveal__item" style={{ animationDelay: "170ms" }}>{title}</h1>
            <p className="mt-3 text-sm leading-6 text-ink-soft page-reveal__item" style={{ animationDelay: "220ms" }}>{description}</p>
            <div className="mt-7 page-reveal__item" style={{ animationDelay: "280ms" }}>{children}</div>
          </div>
        </div>

        <aside className="relative hidden overflow-hidden rounded-[0.35rem] border-[1.5px] border-ink bg-forest lg:flex lg:flex-col lg:justify-between lg:p-10 page-reveal__image">
          <div
            className="pointer-events-none absolute -right-10 top-6 select-none font-display text-[16rem] leading-none text-sun-soft/15"
            aria-hidden="true"
          >
            R
          </div>
          <div className="relative">
            <span className="stamp text-sun-soft page-reveal__item" style={{ animationDelay: "180ms" }}>Service réel</span>
            <h2 className="mt-5 max-w-md font-display text-4xl leading-[0.98] text-white page-reveal__item" style={{ animationDelay: "240ms" }}>
              Une cuisine plus claire, un service plus serein.
            </h2>
            <p className="mt-4 max-w-md text-sm leading-6 text-white/80 page-reveal__item" style={{ animationDelay: "300ms" }}>
              Commandes, production, livraisons et caisse restent lisibles sur le téléphone,
              même en pleine lumière.
            </p>
          </div>
          <div className="page-reveal__item" style={{ animationDelay: "360ms" }}>
            <FoodFrame
              src="/images/auth-hero.webp"
              alt="Illustration d'une cuisine de restaurant en service"
              sizes="(max-width: 1024px) 0px, 42vw"
              shape="portrait"
              onDark
              className="h-64 shrink-0 lg:h-[22rem]"
            />
          </div>
          <div className="relative flex flex-wrap gap-2 page-reveal__item" style={{ animationDelay: "420ms" }}>
            <span className="rounded-[0.2rem] border border-white/30 bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.08em] text-white">
              Mobile d&apos;abord
            </span>
            <span className="rounded-[0.2rem] border border-white/30 bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.08em] text-white">
              F CFA sans décimale
            </span>
            <span className="rounded-[0.2rem] border border-white/30 bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.08em] text-white">
              Actions simples
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
