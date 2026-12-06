import Link from "next/link";
import { PublicShell } from "@/features/marketing/components/public-shell";
import type { LegalBlock, LegalDocument as LegalDocumentData } from "../services/legal-content";

function Block({ block }: { block: LegalBlock }) {
  switch (block.kind) {
    case "paragraph":
      return <p className="text-sm leading-7 text-ink-soft sm:text-base">{block.text}</p>;
    case "list":
      return (
        <ul className="space-y-2">
          {block.items.map((item) => (
            <li key={item} className="flex gap-3 text-sm leading-6 text-ink-soft sm:text-base">
              <span aria-hidden="true" className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      );
    case "note":
      return (
        <p
          className={`border-l-2 px-4 py-3 text-sm leading-6 ${
            block.tone === "warning"
              ? "border-warning bg-warning-surface text-warning-ink"
              : "border-forest bg-inset text-ink-soft"
          }`}
        >
          {block.text}
        </p>
      );
    case "table":
      return (
        <div className="overflow-x-auto border border-border">
          <table className="w-full min-w-[36rem] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b-2 border-ink">
                {block.head.map((cell) => (
                  <th key={cell} scope="col" className="px-3 py-2 font-semibold text-ink">
                    {cell}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row) => (
                <tr key={row.join("·")} className="border-b border-border/70 last:border-0">
                  {row.map((cell, index) => (
                    <td key={index} className="px-3 py-2 align-top text-ink-soft">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
  }
}

const siblingLinks = [
  { href: "/mentions-legales", label: "Mentions légales" },
  { href: "/confidentialite", label: "Confidentialité" },
  { href: "/conditions-generales", label: "Conditions générales" },
  { href: "/retractation", label: "Rétractation" },
  { href: "/cookies", label: "Cookies" },
];

export function LegalDocument({ document }: { document: LegalDocumentData }) {
  return (
    <PublicShell>
      <article className="mx-auto w-full max-w-7xl px-4 pb-16 pt-10 sm:px-6 lg:px-8 lg:pt-14">
        <header className="max-w-4xl">
          <p className="eyebrow text-brand page-reveal__item" style={{ animationDelay: "60ms" }}>
            {document.eyebrow}
          </p>
          <h1
            className="mt-3 font-display text-5xl leading-[0.98] text-ink sm:text-6xl page-reveal__item"
            style={{ animationDelay: "130ms" }}
          >
            {document.title}
          </h1>
          <p
            className="mt-5 max-w-2xl text-base leading-7 text-ink-soft page-reveal__item"
            style={{ animationDelay: "200ms" }}
          >
            {document.lede}
          </p>
          <p
            className="mt-4 text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft page-reveal__item"
            style={{ animationDelay: "250ms" }}
          >
            {document.code} · Mise à jour : {document.updatedAt}
          </p>
        </header>

        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] lg:gap-14">
          <aside className="h-fit space-y-6 lg:sticky lg:top-24">
            <div
              className="service-card p-4 page-reveal__item"
              style={{ animationDelay: "280ms" }}
            >
              <p className="eyebrow text-brand">En trois points</p>
              <ul className="mt-3 space-y-3">
                {document.summary.map((point) => (
                  <li key={point} className="text-sm leading-6 text-ink-soft">
                    {point}
                  </li>
                ))}
              </ul>
            </div>
            <nav aria-label="Sommaire du document" className="page-reveal__item" style={{ animationDelay: "330ms" }}>
              <p className="eyebrow text-ink-soft">Sommaire</p>
              <ol className="mt-3 space-y-1.5">
                {document.sections.map((section) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className="inline-flex min-h-9 items-center text-sm font-semibold text-forest transition-colors hover:text-brand"
                    >
                      {section.title}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </aside>

          <div className="space-y-10">
            {document.sections.map((section) => (
              <section
                key={section.id}
                id={section.id}
                className="scroll-mt-28 border-b border-border/70 pb-8 last:border-0"
              >
                <h2 className="font-display text-2xl leading-tight text-ink sm:text-3xl">
                  {section.title}
                </h2>
                <div className="mt-4 space-y-4">
                  {section.blocks.map((block, index) => (
                    <Block key={index} block={block} />
                  ))}
                </div>
              </section>
            ))}

            <nav aria-label="Autres documents légaux" className="flex flex-wrap gap-x-6 gap-y-2">
              {siblingLinks
                .filter((link) => link.href !== `/${document.slug}`)
                .map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="inline-flex min-h-11 items-center border-b border-border text-sm font-semibold text-forest transition-colors hover:text-brand"
                  >
                    {link.label}
                  </Link>
                ))}
            </nav>
          </div>
        </div>
      </article>
    </PublicShell>
  );
}
