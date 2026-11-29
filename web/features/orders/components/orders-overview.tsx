"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import type { OrderChannel } from "@/features/orders/types/order-draft";
import { ArrowRightIcon, OrdersIcon, PlusIcon } from "@/shared/components/icons";
import { Button, Card, DemoNote, EmptyState, PageHeader, StatusBadge, TextField } from "@/shared/components/ui";
import { demoOrders } from "../services/demo-orders";
import { useLocalDrafts } from "../hooks/use-local-drafts";
import { calculateOrderTotalCents, formatAmount, formatChannelLabel } from "../services/order-draft";
import { statusEntries, statusLabel, statusTone } from "../services/status-labels";

const channelOptions: { value: "all" | OrderChannel; label: string }[] = [
  { value: "all", label: "Tous les canaux" },
  { value: "sur-place", label: "Sur place" },
  { value: "a-emporter", label: "À emporter" },
  { value: "livraison", label: "Livraison" },
];

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Africa/Porto-Novo",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function OrdersOverview() {
  const drafts = useLocalDrafts();
  const [search, setSearch] = useState("");
  const [channel, setChannel] = useState<"all" | OrderChannel>("all");

  const orders = [...drafts, ...demoOrders];
  const filtered = orders.filter((order) => {
    const matchesChannel = channel === "all" || order.channel === channel;
    const term = search.trim().toLocaleLowerCase("fr-FR");
    const matchesSearch =
      term.length === 0 ||
      order.id.toLocaleLowerCase("fr-FR").includes(term) ||
      order.customerLabel.toLocaleLowerCase("fr-FR").includes(term);
    return matchesChannel && matchesSearch;
  });

  function resetFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearch("");
    setChannel("all");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <PageHeader
          eyebrow="Commandes · ORD-01 · ORD-09"
          title="Commandes du jour"
          description="Les brouillons locaux et les exemples sont clairement distingués."
        />
        <Link
          href="/commandes/nouvelle"
          className="inline-flex min-h-12 items-center gap-2 rounded-pill bg-terracotta px-6 py-3 text-base font-semibold text-white shadow-float transition-colors hover:bg-terracotta-strong"
        >
          <PlusIcon className="h-5 w-5" />
          Nouvelle commande
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <DemoNote />
        <span className="text-xs text-ink-soft">Aucune commande réelle n’est enregistrée par cet aperçu.</span>
      </div>

      <Card variant="editorial">
        <form
          onSubmit={resetFilters}
          className="grid gap-3 border-b border-border/70 pb-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,12rem)_auto]"
        >
          <TextField
            id="orders-search"
            label="Rechercher"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Numéro ou client"
          />
          <div className="space-y-2">
            <label htmlFor="orders-channel" className="block text-sm font-semibold text-ink">
              Canal
            </label>
            <select
              id="orders-channel"
              value={channel}
              onChange={(event) => setChannel(event.target.value as "all" | OrderChannel)}
              className="min-h-12 w-full rounded-2xl border border-border bg-surface px-4 py-3 text-sm text-ink focus:border-brand"
            >
              {channelOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <Button type="submit" variant="secondary" fullWidth>
              Réinitialiser
            </Button>
          </div>
        </form>

        <div>
          {filtered.length === 0 ? (
            <EmptyState
              icon={<OrdersIcon className="h-8 w-8" />}
              title="Aucune commande affichée"
              description="Modifiez les filtres ou créez un brouillon local pour vérifier le parcours."
            />
          ) : (
            filtered.map((order) => {
              const local = drafts.some((draft) => draft.id === order.id);
              return (
                <article key={order.id} className="border-b border-border/70 py-5 last:border-0">
                  <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/commandes/${order.id}`}
                          className="font-display text-xl text-ink decoration-brand underline-offset-4 hover:underline"
                        >
                          {order.id}
                        </Link>
                        {local ? <StatusBadge tone="lavender">Brouillon local</StatusBadge> : null}
                        {!local ? <StatusBadge tone="neutral">Exemple</StatusBadge> : null}
                      </div>
                      <p className="mt-1 text-sm text-ink-soft">
                        {order.customerLabel} · {formatChannelLabel(order.channel)} · {formatDate(order.createdAt)}
                      </p>
                    </div>
                    <p className="font-display text-2xl text-ink tabular-nums">
                      {formatAmount(calculateOrderTotalCents(order.lines), order.currency)}
                    </p>
                  </div>

                  <dl className="mt-4 grid gap-x-4 gap-y-3 border-t border-border/60 pt-3 sm:grid-cols-2 xl:grid-cols-4">
                    {statusEntries(order.statuses).map((entry) => (
                      <div key={entry.key} className="flex items-center justify-between gap-2">
                        <dt className="text-xs font-semibold text-ink-soft">{entry.label}</dt>
                        <dd>
                          <StatusBadge tone={statusTone(entry.value)}>{statusLabel(entry.value)}</StatusBadge>
                        </dd>
                      </div>
                    ))}
                  </dl>

                  <div className="mt-4 flex justify-end">
                    <Link
                      href={`/commandes/${order.id}`}
                      className="inline-flex min-h-11 items-center gap-2 rounded-pill px-3 text-sm font-semibold text-brand transition-colors hover:bg-brand-tint"
                    >
                      Ouvrir la commande
                      <ArrowRightIcon className="h-4 w-4" />
                    </Link>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </Card>
    </div>
  );
}
