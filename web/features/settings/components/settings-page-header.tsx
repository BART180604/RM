import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRightIcon } from "@/shared/components/icons";
import { DemoNote } from "@/shared/components/ui";

export function SettingsPageHeader({
  code,
  title,
  description,
  children,
}: {
  code: string;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <header className="grid gap-6 border-b-2 border-ink pb-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
      <div>
        <p className="eyebrow text-brand page-reveal__item" style={{ animationDelay: "40ms" }}>Paramètres · {code}</p>
        <h1 className="mt-2 max-w-3xl font-display text-4xl leading-[1.05] text-ink sm:text-5xl page-reveal__item" style={{ animationDelay: "120ms" }}>
          {title}
        </h1>
        <p className="mt-4 max-w-2xl text-sm text-ink-soft page-reveal__item" style={{ animationDelay: "190ms" }}>{description}</p>
        <div className="mt-4 flex flex-wrap items-center gap-3 page-reveal__item" style={{ animationDelay: "250ms" }}>
          <DemoNote />
          <span className="text-xs text-ink-soft">
            Aucune modification n&apos;est envoyée.
          </span>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3 page-reveal__item" style={{ animationDelay: "300ms" }}>
        {children}
        <Link
          href="/parametres"
          className="inline-flex min-h-11 items-center gap-2 border-b border-ink text-sm font-semibold text-ink transition-colors hover:text-brand"
        >
          Tous les paramètres
          <ArrowRightIcon className="h-4 w-4" />
        </Link>
      </div>
    </header>
  );
}
