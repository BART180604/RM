"use client";

import Link from "next/link";
import { useState } from "react";
import { useLocalCustomers } from "@/features/customers/hooks/use-local-customers";
import { demoCustomers } from "@/features/customers/services/demo-customers";
import {
  customerInitials,
  formatPhone,
  searchCustomers,
  sortCustomers,
} from "@/features/customers/services/customer-rules";
import { formatDate } from "@/shared/utils/formatDate";
import { PinIcon, PhoneIcon, PlusIcon } from "@/shared/components/icons";
import {
  DemoNote,
  LedgerField,
  LedgerFigure,
  LedgerSection,
  SignalStrip,
  StatusBadge,
} from "@/shared/components/ui";

const filters = [
  { id: "all", label: "Tous" },
  { id: "delivery", label: "Avec adresse" },
  { id: "frequent", label: "3 commandes et plus" },
] as const;

type FilterId = (typeof filters)[number]["id"];

export function CustomersOverview() {
  const local = useLocalCustomers();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterId>("all");
  const customers = [...local, ...demoCustomers];

  const visible = sortCustomers(
    searchCustomers(customers, query).filter((customer) => {
      if (filter === "delivery") {
        return customer.addresses.length > 0;
      }
      if (filter === "frequent") {
        return customer.orderCount >= 3;
      }
      return true;
    }),
  );

  const addressCount = customers.filter((customer) => customer.addresses.length > 0).length;

  return (
    <div className="space-y-10">
      <header className="grid gap-6 border-b-2 border-ink pb-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <p className="eyebrow text-brand">Répertoire · CUST-01</p>
          <h1 className="mt-2 max-w-3xl font-display text-4xl leading-[1.05] text-ink sm:text-5xl">
            Le bon client, retrouvé avant qu&apos;il ne le demande.
          </h1>
          <p className="mt-4 max-w-2xl text-sm text-ink-soft">
            Recherchez par nom, téléphone, ville ou habitude utile. Les adresses de livraison restent
            attachées à la fiche, pas à une commande isolée.
          </p>
        </div>
        <Link
          href="/clients/nouveau"
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-pill border border-terracotta-strong bg-terracotta px-6 py-3 text-sm font-semibold text-white shadow-float transition-colors hover:bg-terracotta-strong"
        >
          <PlusIcon className="h-5 w-5" />
          Nouveau client
        </Link>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <DemoNote />
        <span className="text-xs text-ink-soft">
          Les fiches marquées « exemple » ne correspondent à aucune personne réelle.
        </span>
      </div>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.7fr)_minmax(18rem,0.8fr)]">
        <LedgerSection
          index="01"
          eyebrow="Recherche"
          title="Feuille du répertoire"
          description="Une ligne par client. Le téléphone est le repère le plus fiable en service."
        >
          <form role="search" onSubmit={(event) => event.preventDefault()} className="relative">
            <label htmlFor="customer-search" className="eyebrow text-ink-soft">
              Nom, téléphone, ville ou habitude
            </label>
            <div className="mt-2 flex min-h-12 items-center gap-3 border-b-2 border-ink bg-transparent px-1">
              <PhoneIcon className="h-5 w-5 text-brand" />
              <input
                id="customer-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Ex. Port de Cotonou, CNSS, +229…"
                className="w-full bg-transparent text-base text-ink outline-none placeholder:text-ink-soft"
              />
            </div>
          </form>

          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 border-b border-border/70 pb-3">
            {filters.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                aria-pressed={filter === item.id}
                className={`min-h-9 text-xs font-semibold uppercase tracking-micro transition-colors ${
                  filter === item.id
                    ? "border-b-2 border-brand text-brand"
                    : "text-ink-soft hover:text-forest"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {visible.length === 0 ? (
            <div className="border-b border-border/70 py-10 text-center">
              <p className="font-display text-2xl text-ink">Aucun client ne correspond.</p>
              <p className="mt-2 text-sm text-ink-soft">
                Essayez un autre terme ou créez une fiche locale.
              </p>
            </div>
          ) : (
            <div>
              {visible.map((customer) => (
                <article
                  key={customer.id}
                  className="grid gap-3 border-b border-border/70 py-4 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
                >
                  <div className="flex min-w-0 items-start gap-4">
                    <span
                      aria-hidden="true"
                      className="flex h-12 w-12 shrink-0 items-center justify-center border border-ink/20 bg-inset font-display text-lg text-forest"
                    >
                      {customerInitials(customer.name)}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/clients/${customer.id}`}
                          className="font-display text-xl leading-tight text-ink underline-offset-4 hover:underline"
                        >
                          {customer.name}
                        </Link>
                        {customer.origin === "demo" ? (
                          <StatusBadge tone="lavender">Exemple</StatusBadge>
                        ) : null}
                      </div>
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-soft">
                        <span className="inline-flex items-center gap-1">
                          <PhoneIcon className="h-3.5 w-3.5" />
                          {formatPhone(customer.phone)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <PinIcon className="h-3.5 w-3.5" />
                          {customer.city}
                        </span>
                      </p>
                      {customer.preferences.length > 0 ? (
                        <p className="mt-2 flex flex-wrap gap-2 text-xs text-ink-soft">
                          {customer.preferences.map((preference) => (
                            <button
                              key={preference}
                              type="button"
                              onClick={() => setQuery(preference)}
                              className="border-b border-dotted border-sage text-ink-soft transition-colors hover:text-brand"
                            >
                              {preference}
                            </button>
                          ))}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex items-end justify-between gap-4 sm:flex-col sm:items-end">
                    <div className="text-right">
                      <p className="font-display text-2xl leading-none text-ink tabular-nums">
                        {customer.orderCount}
                      </p>
                      <p className="eyebrow mt-1 text-ink-soft">commandes</p>
                    </div>
                    <p className="text-xs text-ink-soft">Dernière · {formatDate(customer.lastOrderAt)}</p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </LedgerSection>

        <aside className="space-y-8">
          <LedgerSection
            index="02"
            eyebrow="Repères"
            title="Le répertoire en deux chiffres"
          >
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
              <LedgerFigure
                value={String(customers.length)}
                label="Fiches visibles"
                note={`${local.length} fiche${local.length > 1 ? "s" : ""} locale${local.length > 1 ? "s" : ""} dans cet aperçu`}
              />
              <LedgerFigure
                value={String(addressCount)}
                label="Adresses de livraison"
                note="Repères à confirmer avant la route"
              />
            </div>
            <dl className="mt-6">
              <LedgerField label="Recherche active" value={query || "Aucune"} />
              <LedgerField label="Filtre actif" value={filters.find((item) => item.id === filter)?.label ?? "Tous"} />
            </dl>
          </LedgerSection>

          <SignalStrip label="Confidentialité" tone="warning">
            N&apos;enregistrez que les coordonnées nécessaires à la commande et à la livraison. Les notes
            ne doivent jamais contenir d&apos;information sensible.
          </SignalStrip>
        </aside>
      </div>
    </div>
  );
}
