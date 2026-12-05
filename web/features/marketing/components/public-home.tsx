import Link from "next/link";
import { AlertIcon, ArrowRightIcon, CheckIcon } from "@/shared/components/icons";
import { FoodFrame, LedgerSection, SignalStrip } from "@/shared/components/ui";
import {
  publicCapabilityGroups,
  publicEntryLinks,
  publicLimits,
  publicPrinciples,
  publicSteps,
} from "../services/public-content";
import { PublicShell } from "./public-shell";

export function PublicHome() {
  return (
    <PublicShell active="/">
      <section className="mx-auto grid w-full max-w-7xl gap-10 px-4 pb-10 pt-10 sm:px-6 lg:grid-cols-[1.12fr_0.88fr] lg:items-center lg:gap-14 lg:px-8 lg:pb-14 lg:pt-16">
        <div>
          <p className="eyebrow text-brand">Gestion de restaurant · Bénin / UEMOA</p>
          <h1 className="mt-3 font-display text-4xl leading-[1.04] text-ink sm:text-5xl lg:text-6xl">
            Tenir le service sans perdre le fil.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-ink-soft">
            Commandes, production, invendus, livraisons et caisse dans une seule application
            mobile. Les montants restent en francs entiers, les états restent séparés, et
            l&apos;exploitant garde la décision.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link
              href={publicEntryLinks.preview}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-pill bg-brand px-6 text-base font-semibold text-white shadow-sm transition-colors hover:bg-brand-strong"
            >
              Ouvrir l&apos;aperçu
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
            <Link
              href={publicEntryLinks.capabilities}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-pill border border-border bg-surface px-6 text-base font-semibold text-ink transition-colors hover:bg-surface-muted"
            >
              Voir les fonctionnalités
            </Link>
          </div>
          <p className="mt-4 text-xs text-ink-soft">
            Aperçu local · données fictives · aucune donnée envoyée à un serveur
          </p>
        </div>

        <div>
          <FoodFrame
            src="/images/auth-hero.webp"
            alt="Illustration d'une cuisine de restaurant en service"
            sizes="(max-width: 1024px) 92vw, 38vw"
            shape="arch"
            preload
            className="h-[20rem] sm:h-[24rem] lg:h-[27rem]"
            caption={<span>Image d&apos;illustration — aucun plat réel n&apos;est vendu ici.</span>}
          />
          <dl className="mt-5 grid grid-cols-3 gap-3 border-y border-border py-3">
            <div>
              <dt className="eyebrow text-ink-soft">États séparés</dt>
              <dd className="mt-1 font-display text-3xl leading-none text-ink tabular-nums">4</dd>
            </div>
            <div>
              <dt className="eyebrow text-ink-soft">Devise</dt>
              <dd className="mt-1 font-display text-3xl leading-none text-ink">XOF</dd>
            </div>
            <div>
              <dt className="eyebrow text-ink-soft">Étapes</dt>
              <dd className="mt-1 font-display text-3xl leading-none text-ink tabular-nums">7</dd>
            </div>
          </dl>
        </div>
      </section>

      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <SignalStrip label="Statut de l'aperçu" tone="warning">
          RestauManager est en cours de cadrage avec un restaurant pilote. Ce site présente un
          aperçu local : aucun paiement n&apos;est traité, aucun compte n&apos;est créé et aucune
          donnée n&apos;est envoyée. Les écrans restent à valider sur le terrain.
        </SignalStrip>
      </div>

      <div className="mx-auto w-full max-w-7xl space-y-12 px-4 py-12 sm:px-6 sm:space-y-16 lg:px-8 lg:py-16">
        <LedgerSection
          index="01"
          eyebrow="Principes"
          title="Ce qui guide les écrans"
          description="Quatre choix simples, tenus sur tous les modules, plutôt qu'une promesse de tout automatiser."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            {publicPrinciples.map((principle) => (
              <article
                key={principle.id}
                className="rounded-card border border-border bg-surface p-5 shadow-card"
              >
                <div className="flex items-baseline gap-3">
                  <span className="font-display text-3xl leading-none text-brand tabular-nums">
                    {principle.index}
                  </span>
                  <h3 className="font-display text-xl leading-tight text-ink">{principle.title}</h3>
                </div>
                <p className="mt-3 text-sm leading-6 text-ink-soft">{principle.detail}</p>
              </article>
            ))}
          </div>
        </LedgerSection>

        <LedgerSection
          index="02"
          eyebrow="Modules"
          title="Un aperçu qui couvre tout le service"
          description="Six familles d'écrans, reliées par les mêmes règles de montants, de conservation et de statuts."
          action={
            <Link
              href={publicEntryLinks.capabilities}
              className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-forest transition-colors hover:text-brand"
            >
              Voir le détail
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          }
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {publicCapabilityGroups.map((group) => (
              <Link
                key={group.id}
                href={`${publicEntryLinks.capabilities}#${group.id}`}
                className="group flex h-full flex-col rounded-card border border-border bg-surface p-5 transition-colors hover:border-forest"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="eyebrow text-ink-soft">{group.index}</span>
                  <span className="rounded-pill bg-surface-muted px-2.5 py-1 text-xs font-semibold text-ink-soft tabular-nums">
                    {group.capabilities.length} fonctions
                  </span>
                </div>
                <h3 className="mt-3 font-display text-xl leading-tight text-ink group-hover:text-forest">
                  {group.title}
                </h3>
                <p className="mt-2 flex-1 text-sm leading-6 text-ink-soft">{group.description}</p>
              </Link>
            ))}
          </div>
        </LedgerSection>

        <LedgerSection
          index="03"
          eyebrow="Parcours"
          title="De la configuration au bilan du soir"
          description="Le parcours reste volontairement court : décrire, servir, lire la journée."
        >
          <ol className="grid gap-4 sm:grid-cols-3">
            {publicSteps.map((step) => (
              <li key={step.id} className="border-t-2 border-ink pt-4">
                <p className="font-display text-4xl leading-none text-brand tabular-nums">
                  {step.index}
                </p>
                <h3 className="mt-3 font-display text-xl leading-tight text-ink">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-ink-soft">{step.detail}</p>
              </li>
            ))}
          </ol>
        </LedgerSection>

        <LedgerSection
          index="04"
          eyebrow="Limites"
          title="Ce que cet aperçu ne fait pas"
          description="Dire clairement les limites évite de confondre une démonstration avec un service en production."
        >
          <ul className="grid gap-3 sm:grid-cols-2">
            {publicLimits.map((limit) => (
              <li
                key={limit.id}
                className="flex gap-3 rounded-card border border-border bg-surface p-4"
              >
                <AlertIcon className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
                <div>
                  <p className="text-sm font-bold text-ink">{limit.title}</p>
                  <p className="mt-1 text-sm leading-6 text-ink-soft">{limit.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </LedgerSection>
      </div>

      <section className="border-t border-border bg-forest text-white">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-12 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="max-w-2xl">
            <p className="eyebrow text-lavender">Prendre en main</p>
            <h2 className="mt-2 font-display text-3xl leading-tight sm:text-4xl">
              Ouvrir l&apos;aperçu, sans rien engager.
            </h2>
            <p className="mt-3 text-sm leading-6 text-white/80">
              Parcourez les écrans avec des données fictives, ou reprenez la configuration guidée
              depuis le début. Rien n&apos;est envoyé à un serveur.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              href={publicEntryLinks.preview}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-pill bg-white px-6 text-base font-semibold text-forest transition-colors hover:bg-sage-pale"
            >
              <CheckIcon className="h-4 w-4" />
              Ouvrir l&apos;aperçu
            </Link>
            <Link
              href={publicEntryLinks.onboarding}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-pill border border-white/30 px-6 text-base font-semibold text-white transition-colors hover:bg-white/10"
            >
              Reprendre la configuration
            </Link>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
