"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  calculateLineTotalCents,
  calculateOrderTotalCents,
  demoOrders,
  formatChannelLabel,
  useLocalDrafts,
  type OrderDraft,
} from "@/features/orders";
import { useLocalPayments } from "../hooks/use-local-payments";
import { demoPayments } from "../services/demo-payments";
import {
  calculateCoveredCents,
  calculateRemainingCents,
  formatPaymentAmount,
  paymentMethodLabel,
  visiblePaymentOutcome,
} from "../services/payment-rules";
import { paymentOutcomeLabel, paymentStatusLabel } from "../services/payment-labels";
import { useLocalSettings } from "@/features/settings";
import type { Payment } from "../types/payments.types";
import { AlertIcon, ChevronLeftIcon, PrintIcon } from "@/shared/components/icons";
import { Button, EmptyState, SignalStrip } from "@/shared/components/ui";

function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Africa/Porto-Novo",
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function findOrder(id: string, local: OrderDraft[]): OrderDraft | null {
  return local.find((order) => order.id === id) ?? demoOrders.find((order) => order.id === id) ?? null;
}

export function PaymentReceipt({ paymentId }: { paymentId: string }) {
  const { payments, corrections } = useLocalPayments();
  const localOrders = useLocalDrafts();
  const settings = useLocalSettings();

  const allPayments = useMemo(() => [...payments, ...demoPayments], [payments]);
  const payment = allPayments.find((item) => item.id === paymentId) ?? null;
  const order = payment ? findOrder(payment.orderId, localOrders) : null;

  if (!payment) {
    return (
      <EmptyState
        icon={<AlertIcon className="h-8 w-8" />}
        title="Reçu introuvable"
        description="Ce paiement n'existe pas dans le stockage de cet appareil."
        action={
          <Link
            href="/finances"
            className="inline-flex min-h-11 items-center rounded-pill bg-forest px-5 text-sm font-semibold text-white"
          >
            Retour à la caisse
          </Link>
        }
      />
    );
  }

  const orderPayments = allPayments.filter((item) => item.orderId === payment.orderId);
  const orderTotalCents = order ? calculateOrderTotalCents(order.lines) : 0;
  const coveredCents = order
    ? calculateCoveredCents(orderTotalCents, orderPayments, order.currency)
    : 0;
  const remainingCents = order
    ? calculateRemainingCents(orderTotalCents, orderPayments, order.currency)
    : 0;
  const outcome = order
    ? visiblePaymentOutcome(orderTotalCents, orderPayments, order.currency)
    : "EN_ATTENTE";
  const paymentCorrections = corrections.filter((item) => item.paymentId === payment.id);
  const restaurant = settings.restaurant;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <Link
          href={`/finances/paiements/${payment.id}`}
          className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-forest"
        >
          <ChevronLeftIcon className="h-4 w-4" />
          Retour au paiement
        </Link>
        <Button type="button" variant="secondary" onClick={() => window.print()}>
          <PrintIcon className="h-4 w-4" />
          Imprimer le reçu
        </Button>
      </div>

      <article className="mx-auto w-full max-w-2xl border border-ink bg-surface p-6 sm:p-10 print:border-0 print:p-0 page-reveal__item" style={{ animationDelay: "80ms" }}>
        <header className="border-b-2 border-ink pb-5 text-center">
          <p className="eyebrow text-ink-soft page-reveal__item" style={{ animationDelay: "120ms" }}>Reçu de paiement · FIN-09</p>
          <h1 className="mt-2 font-display text-3xl text-ink page-reveal__item" style={{ animationDelay: "170ms" }}>
            {restaurant.displayName || "RestauManager"}
          </h1>
          <p className="mt-1 text-sm text-ink-soft page-reveal__item" style={{ animationDelay: "220ms" }}>
            {restaurant.address || "Adresse à compléter"}
            {restaurant.city ? ` · ${restaurant.city}` : ""}
          </p>
          <p className="mt-1 text-sm text-ink-soft page-reveal__item" style={{ animationDelay: "260ms" }}>
            {restaurant.phone || "Téléphone à compléter"}
          </p>
        </header>

        <div className="grid gap-4 border-b border-border py-4 text-sm sm:grid-cols-2">
          <div>
            <p className="eyebrow text-ink-soft">Commande</p>
            <p className="mt-1 font-semibold text-ink">{payment.orderId}</p>
            <p className="text-xs text-ink-soft">
              {order ? formatChannelLabel(order.channel) : payment.orderLabel}
            </p>
          </div>
          <div className="sm:text-right">
            <p className="eyebrow text-ink-soft">Paiement</p>
            <p className="mt-1 font-semibold text-ink">{payment.id}</p>
            <p className="text-xs text-ink-soft">{formatDateTime(payment.createdAt)}</p>
          </div>
        </div>

        {order ? (
          <div className="border-b border-border py-4">
            <p className="eyebrow text-ink-soft">Détail des lignes</p>
            <ul className="mt-3 space-y-3">
              {order.lines.map((line) => (
                <li key={line.id} className="text-sm">
                  <div className="flex justify-between gap-4">
                    <span className="font-semibold text-ink">
                      {line.quantity} × {line.nameSnapshot}
                    </span>
                    <span className="tabular-nums text-ink">
                      {formatPaymentAmount(calculateLineTotalCents(line), order.currency)}
                    </span>
                  </div>
                  {line.options.length > 0 ? (
                    <p className="mt-1 text-xs text-ink-soft">
                      {line.options
                        .map((option) => `${option.groupLabel} : ${option.choiceLabel}`)
                        .join(" · ")}
                    </p>
                  ) : null}
                  {line.instruction ? (
                    <p className="mt-1 text-xs italic text-ink-soft">{line.instruction}</p>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="border-b border-border py-4">
            <p className="text-sm text-ink-soft">
              Le détail de la commande n&apos;est plus présent sur cet appareil. Le reçu ne
              reconstitue pas les lignes : seul le montant payé est affiché.
            </p>
          </div>
        )}

        <div className="space-y-2 border-b border-border py-4 text-sm">
          {order ? (
            <>
              <div className="flex justify-between gap-4">
                <span className="text-ink-soft">Total commande</span>
                <span className="font-semibold tabular-nums text-ink">
                  {formatPaymentAmount(orderTotalCents, order.currency)}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-ink-soft">Déjà couvert</span>
                <span className="font-semibold tabular-nums text-ink">
                  {formatPaymentAmount(coveredCents, order.currency)}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-ink-soft">Reste à régler</span>
                <span className="font-semibold tabular-nums text-ink">
                  {formatPaymentAmount(remainingCents, order.currency)}
                </span>
              </div>
            </>
          ) : null}
          <div className="flex justify-between gap-4 border-t border-border pt-2">
            <span className="font-semibold text-ink">Ce paiement</span>
            <span className="font-display text-2xl tabular-nums text-ink">
              {formatPaymentAmount(payment.amountCents, payment.currency)}
            </span>
          </div>
        </div>

        <div className="grid gap-3 border-b border-border py-4 text-sm sm:grid-cols-2">
          <div>
            <p className="eyebrow text-ink-soft">Moyen</p>
            <p className="mt-1 font-semibold text-ink">{paymentMethodLabel(payment.method)}</p>
          </div>
          <div className="sm:text-right">
            <p className="eyebrow text-ink-soft">État</p>
            <p className="mt-1 font-semibold text-ink">{paymentStatusLabel(payment.status)}</p>
            {payment.status === "CONFIRME_PROVIDER" ? (
              <p className="text-xs text-ink-soft">Confirmé par le prestataire</p>
            ) : null}
            {payment.status === "EN_ATTENTE" ? (
              <p className="text-xs text-warning-ink">Non confirmé · ne pas remettre comme payé</p>
            ) : null}
          </div>
          {payment.reference ? (
            <div>
              <p className="eyebrow text-ink-soft">Référence</p>
              <p className="mt-1 text-ink">{payment.reference}</p>
            </div>
          ) : null}
          {payment.provider ? (
            <div>
              <p className="eyebrow text-ink-soft">Prestataire</p>
              <p className="mt-1 text-ink">{payment.provider}</p>
            </div>
          ) : null}
        </div>

        {paymentCorrections.length > 0 ? (
          <div className="border-b border-border py-4 text-sm">
            <p className="eyebrow text-ink-soft">Corrections</p>
            <ul className="mt-2 space-y-2">
              {paymentCorrections.map((correction) => (
                <li key={correction.id} className="flex justify-between gap-3">
                  <span className="text-ink-soft">
                    {correction.kind === "ANNULATION" ? "Annulation" : "Remboursement"} ·{" "}
                    {correction.reason}
                  </span>
                  <span className="font-semibold tabular-nums text-ink">
                    {formatPaymentAmount(correction.amountCents, correction.currency)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <footer className="pt-4 text-center text-xs text-ink-soft">
          <p className="font-semibold text-ink">{paymentOutcomeLabel(outcome)}</p>
          <p className="mt-2">
            Document indicatif, sans valeur fiscale. Les montants sont en francs CFA
            (F CFA), sans décimale.
          </p>
          <p className="mt-1">
            Imprimé depuis cet appareil · {formatDateTime(new Date().toISOString())}
          </p>
        </footer>
      </article>

      <div className="mx-auto max-w-2xl print:hidden">
        <SignalStrip label="Pas une facture certifiée" tone="warning">
          <span className="inline-flex items-start gap-2">
            <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
            Ce reçu ne remplace pas une facture normalisée ni une preuve de paiement du prestataire.
            La numérotation et la signature doivent être confirmées par le service compétent.
          </span>
        </SignalStrip>
      </div>
    </div>
  );
}

export function paymentReceiptHref(payment: Pick<Payment, "id">): string {
  return `/finances/paiements/${payment.id}/recu`;
}
