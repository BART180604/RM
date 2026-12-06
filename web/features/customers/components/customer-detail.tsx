"use client";

import Link from "next/link";
import { useLocalCustomers } from "@/features/customers/hooks/use-local-customers";
import { demoCustomers } from "@/features/customers/services/demo-customers";
import { customerInitials, formatPhone } from "@/features/customers/services/customer-rules";
import { ArrowRightIcon, PinIcon, PhoneIcon } from "@/shared/components/icons";
import {
  DemoNote,
  EmptyState,
  LedgerField,
  LedgerFigure,
  LedgerSection,
  SignalStrip,
  StatusBadge,
} from "@/shared/components/ui";
import { formatDate } from "@/shared/utils/formatDate";
import { formatXofAmount } from "@/shared/utils/formatPrice";

export function CustomerDetail({ customerId }: { customerId: string }) {
  const localCustomers = useLocalCustomers();
  const customer = [...localCustomers, ...demoCustomers].find((item) => item.id === customerId);

  if (!customer) {
    return (
      <EmptyState
        title="Fiche introuvable"
        description="Cette fiche n'est pas disponible sur cet appareil. Elle peut avoir été créée ailleurs."
        action={
          <Link
            href="/clients"
            className="inline-flex min-h-11 items-center rounded-pill bg-terracotta px-5 text-sm font-semibold text-white"
          >
            Retour au répertoire
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-10">
      <header className="grid gap-6 border-b-2 border-ink pb-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div className="flex min-w-0 items-start gap-5">
          <span
            aria-hidden="true"
            className="page-reveal__item flex h-16 w-16 shrink-0 items-center justify-center border border-ink/20 bg-inset font-display text-2xl text-forest"
            style={{ animationDelay: "60ms" }}
          >
            {customerInitials(customer.name)}
          </span>
          <div className="min-w-0">
            <p className="eyebrow text-brand page-reveal__item" style={{ animationDelay: "80ms" }}>Fiche client · CUST-02</p>
            <h1 className="mt-2 break-words font-display text-4xl leading-tight text-ink sm:text-5xl page-reveal__item" style={{ animationDelay: "140ms" }}>
              {customer.name}
            </h1>
            <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-soft page-reveal__item" style={{ animationDelay: "210ms" }}>
              {customer.city ? (
                <span className="inline-flex items-center gap-1">
                  <PinIcon className="h-4 w-4" />
                  {customer.city}
                </span>
              ) : null}
              <a
                href={`tel:${customer.phone}`}
                className="inline-flex min-h-11 items-center gap-1 font-semibold text-brand underline-offset-4 hover:underline"
              >
                <PhoneIcon className="h-4 w-4" />
                Appeler {formatPhone(customer.phone)}
              </a>
              {customer.origin === "demo" ? <StatusBadge tone="lavender">Exemple</StatusBadge> : null}
            </p>
          </div>
        </div>
        <Link
          href={`/clients/${customer.id}/modifier`}
          className="page-reveal__item inline-flex min-h-12 items-center justify-center gap-2 rounded-pill border border-ink bg-transparent px-6 py-3 text-sm font-semibold text-ink transition-colors hover:bg-inset"
          style={{ animationDelay: "260ms" }}
        >
          Corriger la fiche
          <ArrowRightIcon className="h-4 w-4" />
        </Link>
      </header>

      {customer.origin === "demo" ? (
        <div className="flex flex-wrap items-center gap-3 page-reveal__item" style={{ animationDelay: "300ms" }}>
          <DemoNote />
          <span className="text-xs text-ink-soft">Aucune donnée personnelle réelle n&apos;est affichée.</span>
        </div>
      ) : null}

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(18rem,0.8fr)]">
        <div className="space-y-10">
          <LedgerSection
            index="01"
            eyebrow="Coordonnées"
            title="Repères de contact"
            description="Les champs vides restent vides : aucune valeur n'est inventée pour compléter la fiche."
          >
            <dl>
              <LedgerField label="Téléphone" value={formatPhone(customer.phone)} />
              <LedgerField label="E-mail" value={customer.email || "Non renseigné"} />
              <LedgerField label="Ville" value={customer.city || "Non renseignée"} />
              <LedgerField label="Fiche ouverte le" value={formatDate(customer.createdAt)} />
            </dl>
          </LedgerSection>

          <LedgerSection
            index="02"
            eyebrow="Adresses"
            title="Lieux de livraison"
            description="Le repère est affiché avec l'adresse pour éviter les appels inutiles."
          >
            {customer.addresses.length === 0 ? (
              <p className="border-l-2 border-border py-4 pl-4 text-sm text-ink-soft">
                Aucune adresse enregistrée. Ce client commande sur place, à emporter ou son lieu est
                saisi sur la commande.
              </p>
            ) : (
              <div className="space-y-4">
                {customer.addresses.map((address) => (
                  <div key={`${address.label}-${address.line}`} className="border-l-2 border-brand py-1 pl-4">
                    <p className="eyebrow text-brand">{address.label}</p>
                    <p className="mt-1 font-display text-xl text-ink">{address.line}</p>
                    {address.landmark ? (
                      <p className="mt-1 text-sm text-ink-soft">Repère : {address.landmark}</p>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </LedgerSection>

          {customer.notes || customer.preferences.length > 0 ? (
            <LedgerSection index="03" eyebrow="Service" title="À retenir pendant la commande">
              {customer.notes ? (
                <blockquote className="border-l-4 border-terracotta bg-brand-tint/60 px-4 py-3 font-display text-lg text-ink">
                  {customer.notes}
                </blockquote>
              ) : null}
              {customer.preferences.length > 0 ? (
                <p className="mt-4 flex flex-wrap gap-2">
                  {customer.preferences.map((preference) => (
                    <span key={preference} className="border border-border px-3 py-1 text-xs text-ink-soft">
                      {preference}
                    </span>
                  ))}
                </p>
              ) : null}
            </LedgerSection>
          ) : null}
        </div>

        <aside className="space-y-8">
          <LedgerSection index="04" eyebrow="Historique" title="Lecture rapide">
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
              <LedgerFigure
                value={String(customer.orderCount)}
                label="Commandes enregistrées"
                note="Nombre saisi sur cet appareil."
              />
              <LedgerFigure
                value={formatXofAmount(customer.totalSpentCents, customer.currency)}
                label="Total des commandes"
                note="Total cumulé, pas un encaissement confirmé."
              />
            </div>
            <dl className="mt-6">
              <LedgerField label="Dernière commande" value={formatDate(customer.lastOrderAt)} />
            </dl>
          </LedgerSection>

          <SignalStrip label="Minimisation" tone="neutral">
            Cette fiche sert à retrouver le client et à livrer. N&apos;y ajoutez ni donnée de carte,
            ni information de santé, ni mot de passe.
          </SignalStrip>
        </aside>
      </div>
    </div>
  );
}
