import Link from "next/link";
import { ArrowRightIcon } from "@/shared/components/icons";
import { LedgerSection, SignalStrip, StatusBadge } from "@/shared/components/ui";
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
        <p className="eyebrow text-brand">Fonctionnalités · inventaire public</p>
        <h1 className="mt-3 max-w-4xl font-display text-4xl leading-tight text-ink sm:text-5xl">
          Ce que l&apos;aperçu couvre, et ce qu&apos;il ne promet pas encore.
        </h1>
        <p className="mt-4 max-w-3xl text-base leading-7 text-ink-soft">
          Chaque fonction indique son état : utilisable dans cet aperçu local, encore à valider
          avec le restaurant pilote, ou volontairement différée après le service réel. Aucune
          fonction n&apos;est présentée comme déjà adoptée.
        </p>

        <div className="mt-6 flex flex-wrap gap-2">
          {stateOrder.map((state) => (
            <StatusBadge
              key={state}
              tone={state === "apercu" ? "sage" : state === "a-valider" ? "warning" : "neutral"}
            >
              {capabilityStateLabels[state]}
            </StatusBadge>
          ))}
        </div>

        <dl className="mt-5 grid gap-3 sm:grid-cols-3">
          {stateOrder.map((state) => (
            <div key={state} className="rounded-2xl border border-border bg-surface px-4 py-3">
              <dt className="text-sm font-semibold text-ink">{capabilityStateLabels[state]}</dt>
              <dd className="mt-1 text-xs leading-5 text-ink-soft">
                {capabilityStateDetails[state]}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="mx-auto w-full max-w-7xl space-y-12 px-4 pb-12 sm:px-6 lg:px-8">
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

        <SignalStrip label="Limites de l'aperçu" tone="warning">
          Aucun paiement n&apos;est encaissé ni confirmé, aucune invitation n&apos;est envoyée,
          aucun compte serveur n&apos;est créé et aucune migration n&apos;est générée. Les
          fonctions marquées « Différé après le pilote » ne sont pas simulées.
        </SignalStrip>

        <section className="rounded-card border border-border bg-surface p-6 shadow-card sm:p-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <p className="eyebrow text-brand">Continuer</p>
              <h2 className="mt-2 font-display text-2xl leading-tight text-ink sm:text-3xl">
                Le plus simple reste de parcourir les écrans.
              </h2>
              <p className="mt-2 text-sm leading-6 text-ink-soft">
                L&apos;aperçu s&apos;ouvre sans compte serveur. Vous pouvez aussi reprendre la
                configuration guidée pour voir comment les choix sont enregistrés localement.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                href={publicEntryLinks.preview}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-pill bg-brand px-6 text-base font-semibold text-white transition-colors hover:bg-brand-strong"
              >
                Ouvrir l&apos;aperçu
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
              <Link
                href={publicEntryLinks.onboarding}
                className="inline-flex min-h-12 items-center justify-center rounded-pill border border-border bg-surface px-6 text-base font-semibold text-ink transition-colors hover:bg-surface-muted"
              >
                Configuration
              </Link>
            </div>
          </div>
        </section>
      </div>
    </PublicShell>
  );
}
