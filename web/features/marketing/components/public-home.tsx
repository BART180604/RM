import Link from "next/link";
import { AlertIcon, CheckIcon } from "@/shared/components/icons";
import { FoodFrame, LedgerSection } from "@/shared/components/ui";
import {
  publicCapabilityGroups,
  publicEntryLinks,
  publicLimits,
  publicPrinciples,
  publicSteps,
} from "../services/public-content";
import {
  PublicBuilder,
  PublicDemo,
  PublicFaq,
  PublicPricing,
  PublicProblems,
  PublicProfiles,
  PublicSolutions,
  PublicVoices,
} from "./public-platform-sections";
import { PublicShell } from "./public-shell";

export function PublicHome() {
  return (
    <PublicShell active="/">
      <section className="mx-auto grid w-full max-w-7xl gap-12 px-4 pb-14 pt-10 sm:px-6 lg:grid-cols-[1.06fr_0.94fr] lg:items-center lg:gap-16 lg:px-8 lg:pb-20 lg:pt-16">
        <div>
          <h1
            className="font-display text-[2.9rem] leading-[0.95] text-ink sm:text-6xl lg:text-[4.4rem] page-reveal__item"
            style={{ animationDelay: "60ms" }}
          >
            Vous tenez la maison.
            <br />
            <em className="font-display italic text-brand">On tient le reste.</em>
          </h1>
          <p
            className="mt-6 max-w-xl text-base leading-7 text-ink-soft page-reveal__item"
            style={{ animationDelay: "150ms" }}
          >
            Mijora réunit le service, la cuisine, la caisse et les livraisons dans une application
            pensée pour le téléphone. Les prix restent en francs entiers, les états restent séparés,
            et c&apos;est vous qui tranchez.
          </p>
          <div
            className="mt-7 flex flex-col gap-3 sm:flex-row page-reveal__item"
            style={{ animationDelay: "220ms" }}
          >
            <Link
              href={publicEntryLinks.capabilities}
              className="inline-flex min-h-12 items-center justify-center rounded-pill bg-brand px-6 text-base font-semibold text-white shadow-soft transition-[transform,background-color,box-shadow] duration-ui ease-editorial hover:-translate-y-0.5 hover:bg-brand-strong hover:shadow-lift"
            >
              Découvrir les espaces
            </Link>
            <Link
              href={publicEntryLinks.preview}
              className="inline-flex min-h-12 items-center justify-center rounded-pill border border-ink/15 bg-surface px-6 text-base font-semibold text-ink shadow-soft transition-[transform,background-color,box-shadow] duration-ui ease-editorial hover:-translate-y-0.5 hover:bg-sun-soft hover:shadow-lift"
            >
              Ouvrir l&apos;aperçu
            </Link>
          </div>
          <p
            className="mt-4 text-xs font-semibold text-ink-soft page-reveal__item"
            style={{ animationDelay: "280ms" }}
          >
            Sans compte pour parcourir. Les exemples sont signalés.
          </p>

          <dl
            className="mt-9 grid max-w-lg grid-cols-3 gap-3 border-t border-border/70 pt-5 page-reveal__item"
            style={{ animationDelay: "340ms" }}
          >
            <div>
              <dt className="text-xs font-semibold text-ink-soft">États suivis</dt>
              <dd className="mt-1 font-display text-3xl leading-none text-ink tabular-nums">4</dd>
            </div>
            <div className="border-l border-border pl-3">
              <dt className="text-xs font-semibold text-ink-soft">Étapes</dt>
              <dd className="mt-1 font-display text-3xl leading-none text-ink tabular-nums">7</dd>
            </div>
            <div className="border-l border-border pl-3">
              <dt className="text-xs font-semibold text-ink-soft">Devise</dt>
              <dd className="mt-1 font-display text-2xl leading-none text-ink">F CFA</dd>
            </div>
          </dl>
        </div>

        <div className="relative mx-auto w-full max-w-md pb-10 lg:max-w-none page-reveal__image">
          <FoodFrame
            src="/images/auth-hero.webp"
            alt="Cuisine de restaurant en service"
            sizes="(max-width: 1024px) 92vw, 38vw"
            shape="arch"
            preload
            className="h-[24rem] sm:h-[28rem] lg:h-[32rem]"
            caption={<span>Aperçu illustratif</span>}
          />

          <div className="absolute -right-1 top-4 z-10 hidden rounded-2xl border border-border/70 bg-surface px-3.5 py-2.5 shadow-float sm:block">
            <p className="text-xs font-semibold text-ink">Commande n° 24</p>
            <p className="text-[0.7rem] text-ink-soft">Prête pour le comptoir</p>
          </div>

          <div className="service-card absolute -bottom-2 left-2 right-6 z-10 p-4 sm:left-6 sm:right-10">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-semibold text-ink-soft">Le service du soir</p>
              <span className="stamp text-forest-text">Aperçu</span>
            </div>
            <div className="mt-3 flex items-end justify-between gap-3">
              <div>
                <p className="font-display text-3xl leading-none text-ink tabular-nums">38</p>
                <p className="mt-1 text-xs font-semibold text-ink-soft">couverts attendus</p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-2.5 py-1 text-xs font-semibold text-success">
                <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
                En cours
              </span>
            </div>
            <div className="mt-3 flex h-9 items-end gap-1" aria-hidden="true">
              {[38, 62, 45, 78, 56, 88, 70, 94, 64, 82].map((height, index) => (
                <span
                  key={index}
                  className="flex-1 rounded-full bg-brand/25"
                  style={{ height: `${height}%` }}
                />
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-2 text-xs font-semibold text-ink-soft">
              <span className="inline-flex items-center gap-1.5">
                <CheckIcon className="h-3.5 w-3.5 text-success" /> Caisse clôturée sans écart
              </span>
              <span className="text-ink tabular-nums">0 F</span>
            </div>
          </div>
        </div>
      </section>

      <div className="ticker justify-center text-center">
        <span>Prix en F CFA</span>
        <span aria-hidden="true">·</span>
        <span>Quatre états séparés</span>
        <span aria-hidden="true">·</span>
        <span>Décision humaine</span>
        <span aria-hidden="true">·</span>
        <span>Pensé pour le téléphone</span>
        <span aria-hidden="true">·</span>
        <span>Saisies conservées sur l&apos;appareil</span>
      </div>

      <div className="mx-auto w-full max-w-7xl space-y-14 px-4 py-14 sm:px-6 sm:space-y-20 lg:px-8 lg:py-20">
        <PublicProblems />
        <PublicSolutions />

        <LedgerSection
          eyebrow="Les règles"
          title="Quatre règles. Pas de mauvaise surprise."
          description="Pas une promesse de tout automatiser : quatre choix tenus sur chaque écran, du premier plat au dernier encaissement."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            {publicPrinciples.map((principle) => (
              <article key={principle.id} className="service-card p-5">
                <div className="flex items-start justify-between gap-3">
                  <span className="font-display text-5xl leading-none text-brand tabular-nums">
                    {principle.index}
                  </span>
                  <span className="stamp text-forest-text">{principle.id === "decision" ? "Vous" : "Tenu"}</span>
                </div>
                <h3 className="mt-4 font-display text-2xl leading-tight text-ink">
                  {principle.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-ink-soft">{principle.detail}</p>
              </article>
            ))}
          </div>
        </LedgerSection>

        <LedgerSection
          eyebrow="Les écrans"
          title="Tout le service, d'un seul coup d'œil."
          description="Six familles d'écrans, reliées par les mêmes règles de montants, de conservation et de statuts."
          action={
            <Link
              href={publicEntryLinks.capabilities}
              className="inline-flex min-h-11 items-center gap-2 rounded-pill border border-ink/20 px-4 text-sm font-bold text-ink transition-colors hover:bg-sun-soft"
            >
              Voir le détail
            </Link>
          }
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {publicCapabilityGroups.map((group) => (
              <Link
                key={group.id}
                href={`${publicEntryLinks.capabilities}#${group.id}`}
                className="service-card group flex h-full flex-col p-5"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-display text-3xl leading-none text-brand tabular-nums">
                    {group.index}
                  </span>
                  <span className="rounded-full border border-ink/20 bg-sun-soft px-2 py-1 text-[0.7rem] font-semibold text-warning-ink tabular-nums">
                    {group.capabilities.length} fonctions
                  </span>
                </div>
                <h3 className="mt-4 font-display text-2xl leading-tight text-ink group-hover:text-brand">
                  {group.title}
                </h3>
                <p className="mt-2 flex-1 text-sm leading-6 text-ink-soft">{group.description}</p>
                <span className="mt-4 inline-flex items-center gap-2 border-t border-ink/15 pt-3 text-sm font-bold text-forest-text">
                  Ouvrir
                </span>
              </Link>
            ))}
          </div>
        </LedgerSection>

        <PublicProfiles />
        <PublicDemo />
        <PublicBuilder />

        <LedgerSection
          eyebrow="Le parcours"
          title="Trois temps. Pas dix écrans."
          description="Le parcours reste volontairement court : installer, servir, lire la journée."
        >
          <ol className="grid gap-4 sm:grid-cols-3">
            {publicSteps.map((step) => (
              <li key={step.id} className="border-t-[3px] border-ink pt-4">
                <p className="font-display text-5xl leading-none text-brand tabular-nums">
                  {step.index}
                </p>
                <h3 className="mt-3 font-display text-2xl leading-tight text-ink">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-ink-soft">{step.detail}</p>
              </li>
            ))}
          </ol>
        </LedgerSection>

        <LedgerSection
          eyebrow="Les limites"
          title="Les limites, dites clairement."
          description="Voici les limites de fonctionnement à connaître avant d’utiliser chaque parcours."
        >
          <ul className="grid gap-4 sm:grid-cols-2">
            {publicLimits.map((limit) => (
              <li key={limit.id} className="flex gap-3 border-l-[3px] border-brand bg-sun-soft/60 p-4">
                <AlertIcon className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
                <div>
                  <p className="text-sm font-bold text-ink">{limit.title}</p>
                  <p className="mt-1 text-sm leading-6 text-ink-soft">{limit.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </LedgerSection>

        <PublicPricing />
        <PublicVoices />
        <PublicFaq />
      </div>

      <section className="border-t-[3px] border-ink bg-forest text-white">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-7 px-4 py-12 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8 lg:py-14">
          <div className="max-w-2xl">
            <p className="eyebrow text-sun-soft">Prendre en main</p>
            <h2 className="mt-2 font-display text-4xl leading-none sm:text-5xl">
              Entrez. Regardez. Décidez.
            </h2>
            <p className="mt-3 text-sm leading-6 text-white/80">
              Parcourez les espaces de gestion ou configurez votre établissement. Les exemples
              sont signalés et les saisies restent sur cet appareil.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              href={publicEntryLinks.preview}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-pill bg-sun-soft px-6 text-base font-bold text-forest-strong-text transition-colors hover:bg-white"
            >
              <CheckIcon className="h-4 w-4" />
              Mon espace
            </Link>
            <Link
              href={publicEntryLinks.onboarding}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-pill border border-white/30 px-6 text-base font-semibold text-white transition-colors hover:bg-white/10"
            >
              Configurer le restaurant
            </Link>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
