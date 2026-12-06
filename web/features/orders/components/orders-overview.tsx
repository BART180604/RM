"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import type { OrderChannel, OrderDraft } from "@/features/orders/types/order-draft";
import { ArrowRightIcon, OrdersIcon, PlusIcon, SearchIcon } from "@/shared/components/icons";
import { EmptyState } from "@/shared/components/ui";
import { demoOrders } from "../services/demo-orders";
import { useLocalDrafts } from "../hooks/use-local-drafts";
import {
  calculateLineTotalCents,
  calculateOrderTotalCents,
  formatAmount,
  formatChannelLabel,
} from "../services/order-draft";
import {
  filterOrders,
  getOrderCoverPhotos,
  getOrderGalleryPhotos,
  type OrderPeriod,
  type PreparationFilter,
} from "../services/order-presentation";
import { statusLabel, statusTone } from "../services/status-labels";
import { OrderPhotoGallery } from "./order-photo-gallery";
import { OrderStatusSummary } from "./order-status-summary";

const channelOptions: { value: "all" | OrderChannel; label: string }[] = [
  { value: "all", label: "Tous les modes" },
  { value: "sur-place", label: "Sur place" },
  { value: "a-emporter", label: "À emporter" },
  { value: "livraison", label: "Livraison" },
];

const periodOptions: { value: OrderPeriod; label: string }[] = [
  { value: "all", label: "Toutes les périodes" },
  { value: "today", label: "Aujourd’hui" },
  { value: "7-days", label: "7 derniers jours" },
  { value: "30-days", label: "30 derniers jours" },
];

const preparationOptions: { value: PreparationFilter; label: string }[] = [
  { value: "all", label: "Toutes" },
  { value: "NON_TRANSMISE", label: "Non transmises" },
  { value: "A_PREPARER", label: "À préparer" },
  { value: "EN_PREPARATION", label: "En préparation" },
  { value: "PRETE", label: "Prêtes" },
];

const toneClasses = {
  neutral: "bg-surface-muted text-ink-soft",
  success: "bg-sage-pale text-forest-strong",
  warning: "bg-warning-surface text-warning-ink",
  danger: "bg-danger-surface text-danger-ink",
  sage: "bg-sage-pale text-forest",
  lavender: "bg-brand-tint text-ink",
} as const;

function formatOrderTime(iso: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Africa/Porto-Novo",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

function formatOrderDate(iso: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Africa/Porto-Novo",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function OrdersOverview() {
  const drafts = useLocalDrafts();
  const [search, setSearch] = useState("");
  const [channel, setChannel] = useState<"all" | OrderChannel>("all");
  const [period, setPeriod] = useState<OrderPeriod>("all");
  const [preparation, setPreparation] = useState<PreparationFilter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const orders = [...drafts, ...demoOrders];
  const baseFilters = { search, channel, period, preparation: "all" as const };
  const matchingOrders = filterOrders(orders, baseFilters);
  const filteredOrders = filterOrders(orders, { ...baseFilters, preparation });
  const selectedOrder =
    filteredOrders.find((order) => order.id === selectedId) ?? filteredOrders[0] ?? null;
  const selectedIsLocal = selectedOrder !== null && drafts.some((draft) => draft.id === selectedOrder.id);
  const heroPhoto = selectedOrder
    ? getOrderCoverPhotos(selectedOrder.lines).find((photo) => photo.imagePath)?.imagePath
    : undefined;
  const currency = filteredOrders[0]?.currency ?? "XOF";
  const totals = filteredOrders.reduce(
    (accumulator, order) => {
      const lines = order.lines;
      return {
        amountCents: accumulator.amountCents + calculateOrderTotalCents(lines),
        items: accumulator.items + lines.reduce((total, line) => total + line.quantity, 0),
      };
    },
    { amountCents: 0, items: 0 },
  );
  const averageCents =
    filteredOrders.length > 0 ? Math.round(totals.amountCents / filteredOrders.length) : 0;
  const toPrepareCount = orders.filter(
    (order) => order.statuses.preparationState === "A_PREPARER",
  ).length;

  function resetFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearch("");
    setChannel("all");
    setPeriod("all");
    setPreparation("all");
  }

  return (
    <div className="orders-editorial space-y-5 sm:space-y-7">
      <header className="orders-cover relative isolate overflow-hidden rounded-[1.75rem] bg-forest px-5 py-6 text-white sm:px-8 sm:py-8 lg:min-h-48">
        {heroPhoto ? (
          <Image
            src={heroPhoto}
            alt=""
            fill
            priority
            unoptimized
            sizes="(max-width: 1023px) 100vw, 75vw"
            className="orders-cover__image page-reveal__image"
          />
        ) : null}
        <div className="orders-cover__veil" aria-hidden="true" />
        <div className="relative flex min-h-36 flex-col justify-between gap-6 sm:min-h-32 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="orders-cover__eyebrow page-reveal__item" style={{ animationDelay: "60ms" }}>Le service, en un regard</p>
            <h1 className="mt-1 font-display text-4xl leading-none sm:text-5xl page-reveal__item" style={{ animationDelay: "130ms" }}>Commandes</h1>
            <p className="mt-2 max-w-lg text-sm leading-6 text-white/85 sm:text-base page-reveal__item" style={{ animationDelay: "200ms" }}>
              Suivez, gérez et servez avec élégance.
            </p>
            <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-white/70 page-reveal__item" style={{ animationDelay: "240ms" }}>
              <span>{orders.length} commande{orders.length > 1 ? "s" : ""} suivie{orders.length > 1 ? "s" : ""}</span>
              <span aria-hidden="true">·</span>
              <span>{toPrepareCount} à préparer</span>
              <span aria-hidden="true">·</span>
              <span>{drafts.length} sur cet appareil</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 page-reveal__item" style={{ animationDelay: "280ms" }}>
            <Link
              href="/commandes/nouvelle"
              className="hidden min-h-11 items-center gap-2 rounded-full bg-surface px-5 text-sm font-semibold text-forest transition-colors hover:bg-white lg:inline-flex"
            >
              <PlusIcon className="h-4 w-4" />
              Nouvelle commande
            </Link>
          </div>
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <span className="text-xs text-ink-soft">
          Les brouillons restent sur cet appareil. Les commandes d’exemple sont signalées.
        </span>
      </div>

      <form
        onSubmit={resetFilters}
        className="orders-filters grid gap-3 rounded-2xl border border-line-soft bg-surface/55 p-3 sm:grid-cols-2 sm:p-4 xl:grid-cols-[minmax(15rem,1.4fr)_minmax(10rem,0.8fr)_minmax(10rem,0.8fr)_auto]"
      >
        <label className="relative block min-w-0">
          <span className="sr-only">Rechercher par numéro ou client</span>
          <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
          <input
            id="orders-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Rechercher un numéro ou un client…"
            className="min-h-11 w-full rounded-full border border-line-soft bg-canvas/75 py-2 pl-11 pr-4 text-sm text-ink placeholder:text-ink-soft/80 focus:border-brand focus:outline-none"
          />
        </label>
        <label className="min-w-0">
          <span className="sr-only">Filtrer par mode de service</span>
          <select
            id="orders-channel"
            value={channel}
            onChange={(event) => setChannel(event.target.value as "all" | OrderChannel)}
            className="min-h-11 w-full rounded-full border border-line-soft bg-canvas/75 px-4 text-sm text-ink focus:border-brand focus:outline-none"
          >
            {channelOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className="min-w-0">
          <span className="sr-only">Filtrer par période</span>
          <select
            id="orders-period"
            value={period}
            onChange={(event) => setPeriod(event.target.value as OrderPeriod)}
            className="min-h-11 w-full rounded-full border border-line-soft bg-canvas/75 px-4 text-sm text-ink focus:border-brand focus:outline-none"
          >
            {periodOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          className="min-h-11 rounded-full px-4 text-sm font-semibold text-forest transition-colors hover:bg-surface-muted"
        >
          Réinitialiser
        </button>
      </form>

      <div
        role="group"
        aria-label="Filtrer par état de préparation"
        className="flex flex-wrap items-center gap-2 page-reveal__item"
        style={{ animationDelay: "120ms" }}
      >
        <span className="mr-1 text-[0.65rem] font-semibold uppercase tracking-[0.12em] text-ink-soft">
          Préparation
        </span>
        {preparationOptions.map((option) => {
          const count =
            option.value === "all"
              ? matchingOrders.length
              : matchingOrders.filter(
                  (order) => order.statuses.preparationState === option.value,
                ).length;
          const active = preparation === option.value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => setPreparation(option.value)}
              aria-pressed={active}
              className={`inline-flex min-h-10 items-center rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                active
                  ? "border-forest bg-forest text-white"
                  : "border-line-soft bg-surface/70 text-ink-soft hover:bg-surface-muted"
              }`}
            >
              {option.label}
              <span
                className={`ml-1.5 tabular-nums ${active ? "text-white/70" : "text-ink-soft/80"}`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <dl className="orders-tally grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line-soft bg-line-soft sm:grid-cols-4 page-reveal__item" style={{ animationDelay: "160ms" }}>
        {[
          {
            label: "Commandes",
            value: String(filteredOrders.length),
            hint: preparation === "all" ? "dans cette vue" : preparationOptions.find((option) => option.value === preparation)?.label ?? "",
          },
          {
            label: "Montant suivi",
            value: formatAmount(totals.amountCents, currency),
            hint: "toutes lignes cumulées",
          },
          {
            label: "Articles",
            value: String(totals.items),
            hint: "quantités additionnées",
          },
          {
            label: "Panier moyen",
            value: formatAmount(averageCents, currency),
            hint: "par commande affichée",
          },
        ].map((figure) => (
          <div key={figure.label} className="bg-surface/80 px-4 py-3">
            <dt className="text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-ink-soft">
              {figure.label}
            </dt>
            <dd className="mt-1 font-display text-2xl leading-none tabular-nums text-ink sm:text-3xl">
              {figure.value}
            </dd>
            <p className="mt-1 truncate text-[0.68rem] text-ink-soft">{figure.hint}</p>
          </div>
        ))}
      </dl>

      {filteredOrders.length === 0 ? (
        <EmptyState
          icon={<OrdersIcon className="h-8 w-8" />}
          title="Aucune commande affichée"
          description="Modifiez la période ou les filtres, ou créez une commande."
          action={
            <Link
              href="/commandes/nouvelle"
              className="inline-flex min-h-11 items-center gap-2 rounded-pill bg-forest px-5 text-sm font-semibold text-white transition-colors hover:bg-forest-strong"
            >
              <PlusIcon className="h-4 w-4" />
              Créer une commande
            </Link>
          }
        />
      ) : (
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(18rem,0.82fr)_minmax(0,1.38fr)]">
          <section
            className="orders-list-panel min-w-0 overflow-hidden rounded-[1.5rem] border border-line-soft bg-surface/50"
            aria-label="Liste des commandes"
          >
            <header className="flex items-center justify-between border-b border-line-soft px-4 py-4 sm:px-5">
              <div>
                <h2 className="font-display text-2xl text-ink">À suivre</h2>
                <p className="mt-0.5 text-xs text-ink-soft">
                  {filteredOrders.length} commande{filteredOrders.length > 1 ? "s" : ""}
                </p>
              </div>
              <span className="font-mono text-xs text-ink-soft">F CFA</span>
            </header>

            <div className="orders-list-scroll divide-y divide-line-soft/70">
              {filteredOrders.map((order, index) => {
                const isSelected = selectedOrder?.id === order.id;
                const local = drafts.some((draft) => draft.id === order.id);
                const coverPhotos = getOrderCoverPhotos(order.lines);
                const preparationTone = statusTone(order.statuses.preparationState);

                return (
                  <article
                    key={order.id}
                    style={{ animationDelay: `${Math.min(index, 6) * 40}ms` }}
                    className={`orders-list-row page-reveal__item grid grid-cols-[minmax(0,1fr)_2.75rem] items-center gap-1 border-l-2 px-2 py-2 transition-colors sm:px-3 ${
                      isSelected
                        ? "border-l-brand bg-brand-tint/55"
                        : "border-l-transparent hover:bg-canvas/65"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedId(order.id)}
                      aria-pressed={isSelected}
                      aria-controls="orders-preview"
                      className="flex min-w-0 items-center gap-3 rounded-xl p-2 text-left focus-visible:outline-offset-2"
                    >
                      <OrderPhotoGallery photos={coverPhotos} mode="compact" />
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="font-mono text-xs font-semibold text-ink">
                            #{order.id.replace(/^CMD(?:-DEMO)?-?/i, "")}
                          </span>
                          {local ? (
                            <span className="rounded-full bg-warning-surface px-2 py-0.5 text-[0.62rem] font-semibold text-warning-ink">
                              Ici
                            </span>
                          ) : (
                            <span className="rounded-full bg-surface-muted px-2 py-0.5 text-[0.62rem] font-semibold text-ink-soft">
                              Exemple
                            </span>
                          )}
                        </span>
                        <span className="mt-1 block truncate text-sm font-medium text-ink">
                          {order.customerLabel}
                        </span>
                        <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.7rem] text-ink-soft">
                          <span>{formatOrderTime(order.createdAt)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatChannelLabel(order.channel)}</span>
                        </span>
                        <span
                          className={`mt-2 inline-flex max-w-full rounded-full px-2.5 py-1 text-[0.64rem] font-semibold leading-4 ${toneClasses[preparationTone]}`}
                        >
                          {statusLabel(order.statuses.preparationState)}
                        </span>
                      </span>
                      <span className="hidden shrink-0 text-right sm:block">
                        <span className="block font-display text-lg font-semibold tabular-nums text-ink">
                          {formatAmount(calculateOrderTotalCents(order.lines), order.currency)}
                        </span>
                        <span className="mt-1 block text-[0.65rem] text-ink-soft">
                          {order.lines.reduce((total, line) => total + line.quantity, 0)} article
                          {order.lines.reduce((total, line) => total + line.quantity, 0) === 1 ? "" : "s"}
                        </span>
                      </span>
                    </button>
                    <Link
                      href={`/commandes/${order.id}`}
                      aria-label={`Ouvrir la commande ${order.id}`}
                      className="flex h-10 w-10 items-center justify-center rounded-full text-forest transition-colors hover:bg-surface-muted focus-visible:outline-offset-1"
                    >
                      <ArrowRightIcon className="h-4 w-4" />
                    </Link>
                  </article>
                );
              })}
            </div>
          </section>

          {selectedOrder ? (
            <QuickOrderPreview
              key={selectedOrder.id}
              order={selectedOrder}
              isLocal={selectedIsLocal}
            />
          ) : null}
        </div>
      )}
    </div>
  );
}

function QuickOrderPreview({ order, isLocal }: { order: OrderDraft; isLocal: boolean }) {
  const photos = getOrderGalleryPhotos(order.lines);
  const totalCents = calculateOrderTotalCents(order.lines);
  const articleCount = order.lines.reduce((total, line) => total + line.quantity, 0);

  return (
    <section
      id="orders-preview"
      className="orders-preview min-w-0 rounded-[1.5rem] border border-line-soft bg-surface/65 p-4 sm:p-5 lg:p-6"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line-soft pb-4 page-reveal__item" style={{ animationDelay: "40ms" }}>
        <div aria-live="polite">
          <p className="eyebrow text-brand">Aperçu de la commande</p>
          <h2 className="mt-1 font-display text-2xl leading-tight text-ink sm:text-3xl">
            #{order.id.replace(/^CMD(?:-DEMO)?-?/i, "")}
          </h2>
          <p className="mt-1 text-xs text-ink-soft">{formatOrderDate(order.createdAt)}</p>
        </div>
        <span
          className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
            isLocal ? "bg-warning-surface text-warning-ink" : "bg-surface-muted text-ink-soft"
          }`}
        >
          {isLocal ? "Brouillon sur cet appareil" : "Exemple"}
        </span>
      </header>

      <div className="grid items-center gap-4 py-4 md:grid-cols-[minmax(0,1fr)_minmax(12rem,0.78fr)] lg:gap-6">
        <div className="orders-preview__gallery rounded-[1.25rem] bg-canvas/65 px-2 py-3 sm:px-4 page-reveal__item" style={{ animationDelay: "90ms" }}>
          <OrderPhotoGallery photos={photos} mode="interactive" />
        </div>

        <div className="min-w-0 page-reveal__item" style={{ animationDelay: "140ms" }}>
          <p className="eyebrow text-ink-soft">Client / service</p>
          <p className="mt-1 font-display text-2xl leading-tight text-ink">{order.customerLabel}</p>
          <p className="mt-2 text-sm text-ink-soft">{formatChannelLabel(order.channel)}</p>

          <div className="mt-5 border-t border-line-soft pt-4">
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.12em] text-ink-soft">
              Total des articles
            </p>
            <p className="mt-1 font-display text-3xl leading-none tabular-nums text-forest">
              {formatAmount(totalCents, order.currency)}
            </p>
            <p className="mt-1 text-xs text-ink-soft">
              {articleCount} article{articleCount > 1 ? "s" : ""}
            </p>
          </div>
        </div>
      </div>

      <div className="border-t border-line-soft py-4 page-reveal__item" style={{ animationDelay: "190ms" }}>
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h3 className="font-display text-xl text-ink">Articles commandés</h3>
          <span className="text-xs text-ink-soft">{order.lines.length} ligne{order.lines.length > 1 ? "s" : ""}</span>
        </div>
        <ul className="divide-y divide-line-soft/70">
          {order.lines.map((line) => (
            <li key={line.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
              <OrderPhotoGallery
                photos={getOrderCoverPhotos([line])}
                mode="compact"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink">
                  {line.quantity} × {line.nameSnapshot}
                </p>
                <p className="mt-0.5 truncate text-xs text-ink-soft">
                  {line.options.map((option) => option.choiceLabel).join(" · ") || "Sans personnalisation"}
                </p>
              </div>
              <p className="shrink-0 text-sm font-medium tabular-nums text-ink">
                {formatAmount(calculateLineTotalCents(line), order.currency)}
              </p>
            </li>
          ))}
        </ul>
      </div>

      {order.instruction ? (
        <p className="border-t border-line-soft py-3 text-sm leading-5 text-ink-soft page-reveal__item" style={{ animationDelay: "240ms" }}>
          <span className="font-semibold text-ink">Instruction :</span> {order.instruction}
        </p>
      ) : null}

      <div className="page-reveal__item" style={{ animationDelay: "280ms" }}>
        <OrderStatusSummary statuses={order.statuses} />
      </div>

      <Link
        href={`/commandes/${order.id}`}
        className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-forest px-5 text-sm font-semibold text-white transition-colors hover:bg-forest-strong sm:w-auto page-reveal__item"
        style={{ animationDelay: "320ms" }}
      >
        Ouvrir la fiche complète
        <ArrowRightIcon className="h-4 w-4" />
      </Link>
    </section>
  );
}
