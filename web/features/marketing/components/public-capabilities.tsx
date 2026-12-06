import Link from "next/link";
import { ArrowRightIcon } from "@/shared/components/icons";
import { LedgerSection, StatusBadge } from "@/shared/components/ui";
import {
  capabilityStateDetails,
  capabilityStateLabels,
  publicCapabilityGroups,
  publicEntryLinks,
} from "../services/public-content";
import type { CapabilityState } from "../types/public.types";
import { CapabilityCard } from "./capability-card";
import { PublicShell } from "./public-shell";

const stateOrder: CapabilityState[] = ["apercu", "a-valider", "differe"];

export function PublicCapabilities() {
  return (
    <PublicShell active="/fonctionnalites">
      <div className="mx-auto w-full max-w-7xl px-4 pb-10 pt-10 sm:px-6 lg:px-8 lg:pt-14">
        <p className="eyebrow text-brand page-reveal__item" style={{ animationDelay: "60ms" }}>Les écrans · inventaire sans filtre</p>
        <h1 className="mt-3 max-w-4xl font-display text-5xl leading-[0.98] text-ink sm:text-6xl page-reveal__item" style={{ animationDelay: "130ms" }}>
          Les espaces de RestauManager.
          <br />
          <em className="font-display italic text-brand">Pensés pour le rythme du service.</em>
        </h1>
        <p className="mt-5 max-w-3xl text-base leading-7 text-ink-soft page-reveal__item" style={{ animationDelay: "200ms" }}>
          Chaque fonction indique clairement si elle est à découvrir, à confirmer avec le
          restaurant ou prévue pour plus tard.
        </p>

        <dl className="mt-7 grid gap-3 sm:grid-cols-3 page-reveal__item" style={{ animationDelay: "280ms" }}>
          {stateOrder.map((state) => (
            <div key={state} className="service-card p-4">
              <dt>
                <StatusBadge tone={state === "apercu" ? "sage" : state === "a-valider" ? "warning" : "neutral"}>
                  {capabilityStateLabels[state]}
                </StatusBadge>
              </dt>
              <dd className="mt-2 text-xs leading-5 text-ink-soft">
                {capabilityStateDetails[state]}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="mx-auto w-full max-w-7xl space-y-14 px-4 pb-14 sm:px-6 sm:space-y-20 lg:px-8">
        {publicCapabilityGroups.map((group) => (
          <div key={group.id} id={group.id} className="scroll-mt-28">
            <LedgerSection
              index={group.index}
              eyebrow="Module"
              title={group.title}
              description={group.description}
            >
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {group.capabilities.map((capability) => (
                  <CapabilityCard key={capability.id} capability={capability} />
                ))}
              </div>
            </LedgerSection>
          </div>
        ))}

        <div className="border-[1.5px] border-ink bg-sun-soft p-5 shadow-[6px_6px_0_var(--sage-pale)] sm:p-6">
          <p className="eyebrow text-warning-ink">Le contrat de confiance</p>
          <p className="mt-2 max-w-3xl font-display text-2xl leading-tight text-ink">
            Aucun paiement encaissé, aucune invitation envoyée, aucun compte en ligne, aucune
            donnée qui part. Les fonctions marquées « Prévu » ne sont pas disponibles.
          </p>
        </div>

        <section className="service-card p-6 sm:p-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <p className="eyebrow text-brand">Continuer</p>
              <h2 className="mt-2 font-display text-3xl leading-none text-ink sm:text-4xl">
                Le plus simple reste de toucher les écrans.
              </h2>
              <p className="mt-2 text-sm leading-6 text-ink-soft">
                Les exemples sont signalés. La configuration guidée conserve vos choix sur cet
                appareil.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                href={publicEntryLinks.preview}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-pill bg-brand px-6 text-base font-semibold text-white shadow-[4px_4px_0_var(--sun-soft)] transition-all hover:-translate-y-0.5 hover:bg-brand-strong"
              >
                Mon espace
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
              <Link
                href={publicEntryLinks.onboarding}
                className="inline-flex min-h-12 items-center justify-center rounded-pill border-2 border-ink bg-surface px-6 text-base font-semibold text-ink transition-colors hover:bg-sun-soft"
              >
                Configurer
              </Link>
            </div>
          </div>
        </section>
      </div>
    </PublicShell>
  );
}
