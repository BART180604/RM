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
  registerTotals,
  visiblePaymentOutcome,
} from "@/features/payments/services/payment-rules";
import type { Payment } from "@/features/payments/types/payments.types";
import { ArrowRightIcon, FinanceIcon } from "@/shared/components/icons";
import {
  DemoNote,
  EditorialHeader,
  EmptyState,
  StatusBadge,
  WorkspaceHero,
} from "@/shared/components/ui";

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
      error: caught instanceof Error ? caught.message : "Le solde n'a pas pu être calculé.",
    };
  }
}

export function CashRegisterOverview() {
  const drafts = useLocalDrafts();
  const { payments: localPayments } = useLocalPayments();
  const orders = [...drafts, ...demoOrders];
  const allPayments = [...localPayments, ...demoPayments];

  const rows = orders.map((order) => {
    const orderPayments = allPayments.filter((payment) => payment.orderId === order.id);
    return { order, orderPayments, summary: paymentSummary(order, orderPayments) };
  });

  const totals = registerTotals(
    rows.map(({ summary, orderPayments }) => ({
      totalCents: summary.totalCents,
      payments: orderPayments,
    })),
  );

  return (
    <div className="space-y-6">
      <WorkspaceHero
        eyebrow="Caisse · le fil des encaissements"
        title="Chaque règlement trouve sa commande."
        description="Vérifiez les paiements par commande et gardez séparés les montants confirmés, partiels et en attente."
        image="/images/menu-poisson-demo.jpg"
        primaryHref="/finances/ouverture"
        primaryLabel="Ouvrir la caisse"
        secondaryHref="/finances/historique"
        secondaryLabel="Voir l'historique"
      />

      <div className="flex flex-wrap items-center gap-3">
        <DemoNote />
      </div>

      <section aria-label="Commandes à encaisser" className="space-y-5">
        <EditorialHeader
          kicker="Caisse · registre du jour"
          title="Commandes à encaisser"
          description="Chaque montant reste entier en F CFA. Les paiements confirmés, en attente et les soldes sont séparés."
          meta={
            <span className="text-xs text-ink-soft">
              {orders.length} commande{orders.length > 1 ? "s" : ""} affichée
              {orders.length > 1 ? "s" : ""} · exemples inclus
            </span>
          }
        />

        <dl className="register-summary">
          <div className="register-figure">
            <dt className="register-figure__label">Reste à encaisser</dt>
            <dd className="register-figure__value">
              {formatAmount(totals.remainingCents, "XOF")}
            </dd>
            <dd className="register-figure__note">
              {totals.settledOrders} soldée{totals.settledOrders > 1 ? "s" : ""} ·{" "}
              {totals.partialOrders} partielle{totals.partialOrders > 1 ? "s" : ""} ·{" "}
              {totals.unpaidOrders} sans paiement
            </dd>
          </div>
          <div className="register-figure">
            <dt className="register-figure__label">Encaissé confirmé</dt>
            <dd className="register-figure__value">
              {formatAmount(totals.coveredCents, "XOF")}
            </dd>
            <dd className="register-figure__note">Paiements reconnus seulement</dd>
          </div>
          <div className="register-figure">
            <dt className="register-figure__label">En attente</dt>
            <dd className="register-figure__value">
              {formatAmount(totals.pendingCents, "XOF")}
            </dd>
            <dd className="register-figure__note">Jamais compté comme encaissé</dd>
          </div>
          <div className="register-figure">
            <dt className="register-figure__label">Total commandé</dt>
            <dd className="register-figure__value">
              {formatAmount(totals.totalCents, "XOF")}
            </dd>
            <dd className="register-figure__note">
              {totals.anomalies > 0
                ? `${totals.anomalies} commande${totals.anomalies > 1 ? "s" : ""} à vérifier`
                : "Aucun dépassement détecté"}
            </dd>
          </div>
        </dl>

        {rows.length === 0 ? (
          <EmptyState
            icon={<FinanceIcon className="h-8 w-8" />}
            title="Aucune commande à encaisser"
            description="Créez un brouillon sur cet appareil ou utilisez les commandes d'exemple pour vérifier le parcours."
          />
        ) : (
          <div className="register-list">
            {rows.map(({ order, orderPayments, summary }) => {
              const isLocal = drafts.some((draft) => draft.id === order.id);
              return (
                <article key={order.id} className="register-entry">
                  <div className="register-entry__head">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/finances/encaissement/${order.id}`}
                          className="register-entry__id"
                        >
                          {order.id}
                        </Link>
                        {isLocal ? (
                          <StatusBadge tone="lavender">Brouillon ici</StatusBadge>
                        ) : (
                          <StatusBadge tone="neutral">Exemple</StatusBadge>
                        )}
                      </div>
                      <p className="register-entry__meta">
                        {order.customerLabel} · {formatDate(order.createdAt)}
                      </p>
                    </div>
                    <div className="register-entry__total">
                      <p className="eyebrow text-ink-soft">Total</p>
                      <p className="register-entry__total-value">
                        {formatAmount(summary.totalCents, order.currency)}
                      </p>
                    </div>
                  </div>

                  <dl className="register-entry__statuses">
                    {statusEntries(order.statuses).map((entry) => (
                      <div key={entry.key} className="register-entry__status">
                        <dt>{entry.label}</dt>
                        <dd>
                          <StatusBadge tone={statusTone(entry.value)}>
                            {statusLabel(entry.value)}
                          </StatusBadge>
                        </dd>
                      </div>
                    ))}
                  </dl>

                  <div className="register-entry__ledger">
                    <div className="register-entry__field">
                      <p className="eyebrow text-ink-soft">Reste à encaisser</p>
                      <p className="register-entry__field-value">
                        {summary.remainingCents === null
                          ? "Solde indisponible"
                          : formatAmount(summary.remainingCents, order.currency)}
                      </p>
                    </div>
                    <div className="register-entry__field">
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
                    <p className="register-entry__error" role="alert">
                      {summary.error}
                    </p>
                  ) : null}

                  {orderPayments.length > 0 ? (
                    <ul className="register-entry__payments">
                      {orderPayments.map((payment) => (
                        <li key={payment.id} className="register-entry__payment">
                          <span>
                            {paymentMethodLabel(payment.method)} ·{" "}
                            <strong className="tabular-nums">
                              {formatPaymentAmount(payment.amountCents, payment.currency)}
                            </strong>
                          </span>
                          <span className="flex flex-wrap items-center gap-2">
                            <StatusBadge tone={paymentStatusTone(payment.status)}>
                              {paymentStatusLabel(payment.status)}
                            </StatusBadge>
                            <Link
                              href={`/finances/paiements/${payment.id}`}
                              className="register-entry__payment-link"
                            >
                              {payment.id}
                            </Link>
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="register-entry__empty">
                      Aucun paiement enregistré pour cette commande.
                    </p>
                  )}

                  <div className="register-entry__actions">
                    <Link
                      href={`/finances/encaissement/${order.id}`}
                      className="register-entry__cta"
                    >
                      Ouvrir l&apos;encaissement
                      <ArrowRightIcon className="h-4 w-4" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
