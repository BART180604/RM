import type { ReactNode } from "react";
import { DemoNote } from "./ui/demo-note";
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
      <div className="mx-auto grid min-h-screen w-full max-w-6xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-12 lg:px-8 lg:py-12">
        <div className="flex flex-col justify-center">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-forest text-white">
              <span className="font-display text-xl leading-none">R</span>
            </span>
            <span className="font-display text-xl text-ink">RestauManager</span>
          </div>
          <div className="mx-auto w-full max-w-md rounded-card border border-border bg-surface p-6 shadow-card sm:p-8">
            <p className="eyebrow mb-2 text-brand">{eyebrow}</p>
            <h1 className="font-display text-3xl leading-tight text-ink sm:text-4xl">{title}</h1>
            <p className="mt-3 text-sm text-ink-soft">{description}</p>
            <div className="mt-7">{children}</div>
            <DemoNote className="mt-6" />
          </div>
        </div>

        <aside className="relative hidden overflow-hidden rounded-card border border-border bg-forest lg:flex lg:flex-col lg:justify-between lg:p-10">
          <div className="absolute inset-0 opacity-25" aria-hidden="true">
            <div className="absolute -left-20 top-20 h-72 w-72 rounded-full bg-sage blur-3xl" />
            <div className="absolute -right-24 bottom-8 h-96 w-96 rounded-full bg-terracotta blur-3xl" />
          </div>
          <div className="relative">
            <p className="eyebrow text-lavender">Pensé pour le service réel</p>
            <h2 className="mt-3 max-w-md font-display text-3xl leading-tight text-white">
              Une cuisine plus claire, un service plus serein.
            </h2>
            <p className="mt-4 max-w-md text-sm leading-6 text-white/80">
              Commandes, production, livraisons et caisse restent lisibles sur le téléphone, même en pleine lumière.
            </p>
          </div>
          <FoodFrame
            src="/images/auth-hero.webp"
            sizes="(max-width: 1024px) 0px, 42vw"
            shape="portrait"
            onDark
            className="h-64 shrink-0 lg:h-[22rem]"
          />
          <div className="relative flex flex-wrap gap-2">
            <span className="rounded-pill border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white">
              Mobile d’abord
            </span>
            <span className="rounded-pill border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white">
              XOF sans décimale
            </span>
            <span className="rounded-pill border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white">
              Actions simples
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
