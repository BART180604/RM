"use client";

import Link from "next/link";
import {
  calculateOrderTotalCents,
  demoOrders,
  formatAmount,
  statusEntries,
  statusLabel,
  statusTone,
  useLocalDrafts,
  type OrderDraft,
} from "@/features/orders";
import { useLocalPayments } from "@/features/payments/hooks/use-local-payments";
import { demoPayments } from "@/features/payments/services/demo-payments";
import {
  paymentOutcomeLabel,
  paymentOutcomeTone,
  paymentStatusLabel,
  paymentStatusTone,
} from "@/features/payments/services/payment-labels";
import {
  calculateRemainingCents,
  formatPaymentAmount,
  paymentMethodLabel,
  visiblePaymentOutcome,
} from "@/features/payments/services/payment-rules";
import type { Payment } from "@/features/payments/types/payments.types";
import { ArrowRightIcon, FinanceIcon } from "@/shared/components/icons";
import { Card, CardContent, CardHeader, DemoNote, EmptyState, PageHeader, StatusBadge } from "@/shared/components/ui";

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Africa/Porto-Novo",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

function paymentSummary(order: OrderDraft, payments: Payment[]) {
  const totalCents = calculateOrderTotalCents(order.lines);
  try {
    return {
      totalCents,
      remainingCents: calculateRemainingCents(totalCents, payments, order.currency),
      outcome: visiblePaymentOutcome(totalCents, payments, order.currency),
      error: null as string | null,
    };
  } catch (caught) {
    return {
      totalCents,
      remainingCents: null,
      outcome: null,
      error: caught instanceof Error ? caught.message : "Le solde n’a pas pu être calculé.",
    };
  }
}

export function CashRegisterOverview() {
  const drafts = useLocalDrafts();
  const { payments: localPayments } = useLocalPayments();
  const orders = [...drafts, ...demoOrders];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Caisse · FIN-01"
        title="Encaissement"
        description="Répartition des paiements par commande, avec solde et résultat visibles selon les confirmations reçues."
        actions={
          <>
            <Link
              href="/finances/historique"
              className="inline-flex min-h-11 items-center rounded-pill border border-border bg-surface px-4 text-sm font-semibold text-ink hover:bg-inset"
            >
              Historique financier
            </Link>
            <Link
              href="/finances/depenses"
              className="inline-flex min-h-11 items-center rounded-pill border border-border bg-surface px-4 text-sm font-semibold text-ink hover:bg-inset"
            >
              Dépenses
            </Link>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <DemoNote />
        <StatusBadge tone="warning">Aucun paiement électronique n’est déclaré réglé sans confirmation</StatusBadge>
      </div>

      <Card>
        <CardHeader
          title="Commandes du jour"
          description="Montants entiers en F CFA, paiements séparés de la commande."
          action={<StatusBadge tone="neutral">{orders.length} commande{orders.length > 1 ? "s" : ""}</StatusBadge>}
        />
        <CardContent>
          {orders.length === 0 ? (
            <EmptyState
              icon={<FinanceIcon className="h-8 w-8" />}
              title="Aucune commande à encaisser"
              description="Créez un brouillon sur cet appareil ou utilisez les commandes d’exemple pour vérifier le parcours."
            />
          ) : (
            <div className="space-y-5">
              {orders.map((order) => {
                const orderPayments = [...localPayments, ...demoPayments].filter(
                  (payment) => payment.orderId === order.id,
                );
                const summary = paymentSummary(order, orderPayments);
                const isLocal = drafts.some((draft) => draft.id === order.id);

                return (
                  <article key={order.id} className="rounded-card border border-border bg-canvas/60 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/finances/encaissement/${order.id}`}
                            className="font-display text-xl text-ink decoration-brand underline-offset-4 hover:underline"
                          >
                            {order.id}
                          </Link>
                          {isLocal ? <StatusBadge tone="lavender">Brouillon ici</StatusBadge> : null}
                          {!isLocal ? <StatusBadge tone="neutral">Exemple</StatusBadge> : null}
                        </div>
                        <p className="mt-1 text-sm text-ink-soft">
                          {order.customerLabel} · {formatDate(order.createdAt)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="eyebrow text-ink-soft">Total</p>
                        <p className="font-display text-2xl text-ink tabular-nums">
                          {formatAmount(summary.totalCents, order.currency)}
                        </p>
                      </div>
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

                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      <div className="rounded-2xl bg-inset px-3 py-3">
                        <p className="eyebrow text-ink-soft">Reste à encaisser</p>
                        <p className="mt-2 font-display text-xl text-forest tabular-nums">
                          {summary.remainingCents === null
                            ? "Solde indisponible"
                            : formatAmount(summary.remainingCents, order.currency)}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-inset px-3 py-3">
                        <p className="eyebrow text-ink-soft">Résultat visible</p>
                        <div className="mt-2">
                          {summary.outcome ? (
                            <StatusBadge tone={paymentOutcomeTone(summary.outcome)}>
                              {paymentOutcomeLabel(summary.outcome)}
                            </StatusBadge>
                          ) : (
                            <StatusBadge tone="danger">Vérifier les paiements</StatusBadge>
                          )}
                        </div>
                      </div>
                    </div>

                    {summary.error ? (
                      <p className="mt-3 rounded-2xl bg-danger-surface px-4 py-3 text-sm font-medium text-danger-ink" role="alert">
                        {summary.error}
                      </p>
                    ) : null}

                    {orderPayments.length > 0 ? (
                      <ul className="mt-4 space-y-2">
                        {orderPayments.map((payment) => (
                          <li
                            key={payment.id}
                            className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2 text-sm"
                          >
                            <span className="text-ink">
                              {paymentMethodLabel(payment.method)} ·{" "}
                              <span className="font-semibold tabular-nums">
                                {formatPaymentAmount(payment.amountCents, payment.currency)}
                              </span>
                            </span>
                            <span className="flex flex-wrap items-center gap-2">
                              <StatusBadge tone={paymentStatusTone(payment.status)}>
                                {paymentStatusLabel(payment.status)}
                              </StatusBadge>
                              <Link
                                href={`/finances/paiements/${payment.id}`}
                                className="min-h-11 inline-flex items-center rounded-pill px-2 text-xs font-semibold text-brand hover:bg-brand-tint"
                              >
                                {payment.id}
                              </Link>
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-3 text-sm text-ink-soft">Aucun paiement enregistré pour cette commande.</p>
                    )}

                    <div className="mt-4 flex justify-end">
                      <Link
                        href={`/finances/encaissement/${order.id}`}
                        className="inline-flex min-h-11 items-center gap-2 rounded-pill px-3 text-sm font-semibold text-brand transition-colors hover:bg-brand-tint"
                      >
                        Ouvrir l’encaissement
                        <ArrowRightIcon className="h-4 w-4" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
