"use client";

import Link from "next/link";
import { ArrowRightIcon } from "@/shared/components/icons";
import { Button, EmptyState } from "@/shared/components/ui";
import { useLocalDrafts } from "../hooks/use-local-drafts";
import { findDemoOrder } from "../services/demo-orders";
import {
  calculateLineTotalCents,
  calculateOrderTotalCents,
  formatAmount,
  formatChannelLabel,
} from "../services/order-draft";
import { getOrderGalleryPhotos } from "../services/order-presentation";
import { statusLabel } from "../services/status-labels";
import { OrderPhotoGallery } from "./order-photo-gallery";
import { OrderStatusSummary } from "./order-status-summary";
import { PreparationTicket } from "./preparation-ticket";

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Africa/Porto-Novo",
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function OrderDetail({ id }: { id: string }) {
  const drafts = useLocalDrafts();
  const order = drafts.find((draft) => draft.id === id) ?? findDemoOrder(id) ?? null;

  if (order === null) {
    return (
      <EmptyState
        icon={<ArrowRightIcon className="h-8 w-8" />}
        title="Commande introuvable"
        description="Aucune commande ne correspond à cet identifiant sur cet appareil."
        action={
          <Link
            href="/commandes"
            className="inline-flex min-h-11 items-center rounded-full bg-forest px-5 text-sm font-semibold text-white"
          >
            Retour aux commandes
          </Link>
        }
      />
    );
  }

  const local = drafts.some((draft) => draft.id === id);
  const photos = getOrderGalleryPhotos(order.lines);
  const totalCents = calculateOrderTotalCents(order.lines);
  const itemCount = order.lines.reduce((total, line) => total + line.quantity, 0);
  const history = [...order.history].sort(
    (left, right) => new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime(),
  );

  return (
    <div className="orders-editorial space-y-5 sm:space-y-7">
      <header className="orders-detail-header">
        <Link
          href="/commandes"
          className="page-reveal__item inline-flex min-h-10 items-center gap-2 rounded-full px-3 text-sm font-medium text-forest-text transition-colors hover:bg-surface-muted"
          style={{ animationDelay: "30ms" }}
        >
          <ArrowRightIcon className="h-4 w-4 rotate-180" />
          Retour aux commandes
        </Link>

        <div className="mt-4 flex flex-col gap-4 border-b border-line-soft pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="eyebrow text-brand page-reveal__item" style={{ animationDelay: "80ms" }}>Fiche de commande</p>
            <div className="mt-1 flex flex-wrap items-end gap-x-4 gap-y-3">
              <p className="detail-focus-number page-reveal__item" style={{ animationDelay: "120ms" }}>#{order.id.replace(/^CMD(?:-DEMO)?-?/i, "")}</p>
              <div className="min-w-0 pb-1 page-reveal__item" style={{ animationDelay: "170ms" }}>
                <p className="detail-focus-kicker"><span className="dashboard-focus-pulse" aria-hidden="true" />{statusLabel(order.statuses.preparationState)}</p>
                <h1 className="mt-1 font-display text-3xl leading-none text-ink sm:text-4xl">{order.customerLabel}</h1>
              </div>
            </div>
            <p className="mt-3 text-sm text-ink-soft page-reveal__item" style={{ animationDelay: "230ms" }}>
              {formatDate(order.createdAt)} <span aria-hidden="true">·</span>{" "}
              {formatChannelLabel(order.channel)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 page-reveal__item" style={{ animationDelay: "280ms" }}>
            <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
              local ? "bg-warning-surface text-warning-ink" : "bg-surface-muted text-ink-soft"
            }`}>
              {local ? "Brouillon sur cet appareil" : "Exemple"}
            </span>
            <Button variant="secondary" onClick={() => window.print()}>
              Imprimer le ticket
            </Button>
          </div>
        </div>
      </header>

      <section className="grid items-center gap-4 rounded-[1.75rem] border border-line-soft bg-surface/55 p-4 sm:p-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(17rem,0.9fr)] lg:gap-8 lg:p-8">
        <div className="order-detail-gallery rounded-[1.35rem] bg-canvas/65 p-2 sm:p-4">
          <OrderPhotoGallery photos={photos} mode="interactive" />
        </div>

        <div className="min-w-0 lg:py-4">
          <p className="eyebrow text-ink-soft">Client / service</p>
          <h2 className="mt-1 break-words font-display text-3xl leading-tight text-ink sm:text-4xl">
            {order.customerLabel}
          </h2>
          <p className="mt-2 text-sm text-ink-soft">{formatChannelLabel(order.channel)}</p>

          {order.instruction ? (
            <div className="mt-5 border-l-2 border-brand/60 pl-4">
              <p className="text-[0.65rem] font-semibold uppercase tracking-[0.12em] text-ink-soft">
                Instruction de service
              </p>
              <p className="mt-1 text-sm leading-6 text-ink">{order.instruction}</p>
            </div>
          ) : null}

          <div className="mt-6 border-t border-line-soft pt-5">
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.12em] text-ink-soft">
              Total des articles
            </p>
            <p className="mt-1 font-display text-4xl leading-none tabular-nums text-forest-text">
              {formatAmount(totalCents, order.currency)}
            </p>
            <p className="mt-2 text-xs text-ink-soft">
              {itemCount} article{itemCount > 1 ? "s" : ""} · {order.lines.length} ligne
              {order.lines.length > 1 ? "s" : ""}
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-[1.5rem] border border-line-soft bg-surface/45 px-4 py-4 sm:px-6">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="eyebrow text-brand">Suivi opérationnel</p>
            <h2 className="mt-1 font-display text-2xl text-ink">États de la commande</h2>
          </div>
          <p className="text-xs text-ink-soft">Chaque état décrit une étape indépendante.</p>
        </div>
        <OrderStatusSummary statuses={order.statuses} />
        <p className="mt-4 text-xs leading-5 text-ink-soft">
          Le paiement possède son propre état, distinct de la commande et de sa préparation.
        </p>
      </section>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(17rem,0.7fr)]">
        <section className="min-w-0 rounded-[1.5rem] border border-line-soft bg-surface/55 p-4 sm:p-6">
          <header className="flex flex-wrap items-end justify-between gap-3 border-b border-line-soft pb-4">
            <div>
              <p className="eyebrow text-brand">Détail du service</p>
              <h2 className="mt-1 font-display text-2xl text-ink sm:text-3xl">Articles commandés</h2>
            </div>
            <span className="text-xs text-ink-soft">{itemCount} article{itemCount > 1 ? "s" : ""}</span>
          </header>

          <ul className="divide-y divide-line-soft/70">
            {order.lines.map((line) => (
              <li key={line.id} className="py-5 first:pt-4 last:pb-0">
                <div className="flex min-w-0 items-start gap-3 sm:gap-4">
                  <OrderPhotoGallery
                    photos={getOrderGalleryPhotos([line])}
                    mode="compact"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
                      <div className="min-w-0">
                        <h3 className="font-display text-xl leading-tight text-ink">
                          {line.quantity} × {line.nameSnapshot}
                        </h3>
                        <p className="mt-1 text-xs text-ink-soft">
                          {formatAmount(line.unitPriceCents, order.currency)} l’unité
                        </p>
                      </div>
                      <p className="shrink-0 font-display text-xl tabular-nums text-forest-text">
                        {formatAmount(calculateLineTotalCents(line), order.currency)}
                      </p>
                    </div>

                    {line.options.length > 0 ? (
                      <ul className="mt-3 flex flex-wrap gap-2">
                        {line.options.map((option) => (
                          <li
                            key={`${line.id}-${option.groupId}-${option.choiceId}`}
                            className="rounded-full bg-canvas px-3 py-1.5 text-xs text-ink-soft"
                          >
                            <span className="font-medium text-ink">{option.choiceLabel}</span>
                            <span> · {option.groupLabel}</span>
                            {option.priceDeltaCents > 0 ? (
                              <span> · +{formatAmount(option.priceDeltaCents, order.currency)}</span>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 text-xs text-ink-soft">Aucune option enregistrée.</p>
                    )}
                    {line.instruction ? (
                      <p className="mt-3 border-l border-sage pl-3 text-sm leading-5 text-ink-soft">
                        {line.instruction}
                      </p>
                    ) : null}
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <dl className="mt-5 space-y-2 border-t border-line-soft pt-4 text-sm">
            <div className="flex items-center justify-between gap-3 text-ink-soft">
              <dt>Total des lignes (options comprises)</dt>
              <dd className="font-medium tabular-nums text-ink">{formatAmount(totalCents, order.currency)}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3 border-t border-line-soft pt-3">
              <dt className="font-semibold text-ink">Total enregistré</dt>
              <dd className="font-display text-2xl font-semibold tabular-nums text-forest-text">
                {formatAmount(totalCents, order.currency)}
              </dd>
            </div>
          </dl>
          <p className="mt-3 text-xs leading-5 text-ink-soft">
            Aucun frais, remise, encaissement ou solde distinct n’est enregistré pour cette commande.
          </p>
        </section>

        <aside className="space-y-5">
          <section className="rounded-[1.5rem] border border-line-soft bg-surface/55 p-4 sm:p-5">
            <p className="eyebrow text-brand">Coordonnées disponibles</p>
            <h2 className="mt-1 font-display text-2xl text-ink">Client / service</h2>
            <p className="mt-3 break-words text-base font-medium text-ink">{order.customerLabel}</p>
            <p className="mt-1 text-sm text-ink-soft">{formatChannelLabel(order.channel)}</p>
            <p className="mt-4 border-t border-line-soft pt-3 text-xs leading-5 text-ink-soft">
              Téléphone et adresse non fournis pour cette commande.
            </p>
          </section>

          <section className="rounded-[1.5rem] border border-line-soft bg-surface/55 p-4 sm:p-5">
            <p className="eyebrow text-brand">Événements enregistrés</p>
            <h2 className="mt-1 font-display text-2xl text-ink">Historique</h2>
            <ol className="mt-4 space-y-4">
              {history.map((entry) => (
                <li key={entry.id} className="relative flex gap-3 pl-1">
                  <span
                    className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-forest"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">{entry.label}</p>
                    <p className="mt-0.5 text-xs leading-5 text-ink-soft">{entry.detail}</p>
                    <p className="mt-1 text-[0.68rem] text-ink-soft">{formatDate(entry.createdAt)}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-4 border-t border-line-soft pt-3 text-xs leading-5 text-ink-soft">
              Seuls les événements présents dans l’historique de cette commande sont affichés.
            </p>
          </section>
        </aside>
      </div>

      <PreparationTicket order={order} />
    </div>
  );
}
