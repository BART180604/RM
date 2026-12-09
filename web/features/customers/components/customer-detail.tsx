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
  EditorialHeader,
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
      <EditorialHeader
        kicker="Fiche client"
        title={customer.name}
        leading={
          <span
            aria-hidden="true"
            className="flex h-14 w-14 items-center justify-center border border-ink/20 bg-inset font-display text-2xl text-forest-text"
          >
            {customerInitials(customer.name)}
          </span>
        }
        meta={
          <>
            {customer.city ? (
              <span className="inline-flex items-center gap-1 text-sm text-ink-soft">
                <PinIcon className="h-4 w-4" />
                {customer.city}
              </span>
            ) : null}
            <a
              href={`tel:${customer.phone}`}
              className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-brand underline-offset-4 hover:underline"
            >
              <PhoneIcon className="h-4 w-4" />
              Appeler {formatPhone(customer.phone)}
            </a>
            {customer.origin === "demo" ? <StatusBadge tone="lavender">Exemple</StatusBadge> : null}
          </>
        }
        action={
          <Link
            href={`/clients/${customer.id}/modifier`}
            className="editorial-header__back"
          >
            Corriger la fiche
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        }
      />

      {customer.origin === "demo" ? (
        <div className="flex flex-wrap items-center gap-3 page-reveal__item" style={{ animationDelay: "300ms" }}>
          <DemoNote />
          <span className="text-xs text-ink-soft">Aucune donnée personnelle réelle n&apos;est affichée.</span>
        </div>
      ) : null}

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(18rem,0.8fr)]">
        <div className="space-y-10">
          <LedgerSection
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
            <LedgerSection eyebrow="Service" title="À retenir pendant la commande">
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
          <LedgerSection eyebrow="Historique" title="Lecture rapide">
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
