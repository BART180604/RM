"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { calculateOrderTotalCents, findDemoOrder, formatAmount, useLocalDrafts } from "@/features/orders";
import { useLocalPayments } from "@/features/payments/hooks/use-local-payments";
import { demoPayments } from "@/features/payments/services/demo-payments";
import { paymentStatusLabel, paymentStatusTone } from "@/features/payments/services/payment-labels";
import {
  calculateRemainingCents,
  createPayment,
  formatPaymentAmount,
  paymentMethodLabel,
  validateAllocations,
} from "@/features/payments/services/payment-rules";
import { savePayment } from "@/features/payments/services/local-payments";
import type { Payment, PaymentAllocation, PaymentMethod } from "@/features/payments/types/payments.types";
import { ArrowRightIcon, CheckIcon, FinanceIcon, OrdersIcon, PlusIcon, XIcon } from "@/shared/components/icons";
import {
  Button,
  DemoNote,
  EditorialHeader,
  EmptyState,
  SelectField,
  StatusBadge,
  TextField,
} from "@/shared/components/ui";

const methodOptions: { value: PaymentMethod; label: string }[] = (
  ["especes", "mobile-money", "carte", "cheque"] as PaymentMethod[]
).map((method) => ({ value: method, label: paymentMethodLabel(method) }));

let fallbackCounter = 0;

function localId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  fallbackCounter += 1;
  return `${prefix}-${Date.now()}-${fallbackCounter}`;
}

function emptyAllocation(): PaymentAllocation {
  return { method: "especes", amountCents: 0, reference: "" };
}

export function PaymentForm({ orderId }: { orderId: string }) {
  const drafts = useLocalDrafts();
  const { payments: localPayments } = useLocalPayments();
  const [rows, setRows] = useState<PaymentAllocation[]>([emptyAllocation()]);
  const [error, setError] = useState("");
  const [createdPayments, setCreatedPayments] = useState<Payment[]>([]);

  const orderPayments = useMemo(
    () => [...localPayments, ...demoPayments].filter((payment) => payment.orderId === orderId),
    [localPayments, orderId],
  );
  const order = drafts.find((draft) => draft.id === orderId) ?? findDemoOrder(orderId) ?? null;

  if (!order) {
    return (
      <EmptyState
        icon={<OrdersIcon className="h-8 w-8" />}
        title="Commande introuvable"
        description="Sélectionnez une commande depuis la caisse pour répartir les paiements."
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

  const totalCents = calculateOrderTotalCents(order.lines);
  let remainingLabel = "Solde indisponible";
  try {
    remainingLabel = formatAmount(
      calculateRemainingCents(totalCents, orderPayments, order.currency),
      order.currency,
    );
  } catch {
    remainingLabel = "Solde indisponible";
  }

  function updateRow(index: number, patch: Partial<PaymentAllocation>) {
    setRows((current) => current.map((row, position) => (position === index ? { ...row, ...patch } : row)));
  }

  function addRow() {
    setRows((current) => [...current, emptyAllocation()]);
  }

  function removeRow(index: number) {
    setRows((current) => current.filter((_, position) => position !== index));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!order) {
      return;
    }
    setError("");
    try {
      const remainingCents = calculateRemainingCents(totalCents, orderPayments, order.currency);
      const allocations = validateAllocations(remainingCents, rows, order.currency);
      const saved = allocations.map((allocation) => {
        const payment = createPayment({
          id: localId("PAY-LOCAL"),
          orderId: order.id,
          orderLabel: order.customerLabel,
          idempotencyKey: localId("IDEM-LOCAL"),
          method: allocation.method,
          amountCents: allocation.amountCents,
          currency: order.currency,
          reference: allocation.reference,
          provider: null,
          createdAt: new Date().toISOString(),
        });
        savePayment(payment);
        return payment;
      });
      setCreatedPayments(saved);
      setRows([emptyAllocation()]);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "La répartition n’a pas pu être enregistrée.");
    }
  }

  return (
    <div className="space-y-6">
      <EditorialHeader
        kicker="Caisse · encaissement"
        title="Répartir le paiement"
        description={`${order.id} · ${order.customerLabel} · ${formatAmount(totalCents, order.currency)}`}
      />

      <div className="flex flex-wrap items-center gap-3">
        <DemoNote />
        <StatusBadge tone="neutral">Enregistrement ici, sans doublon</StatusBadge>
      </div>

      <p className="rounded-2xl border-l-2 border-warning bg-warning-surface px-4 py-3 text-sm text-warning-ink">
        Un paiement mobile money ou carte reste « En attente » tant que la version en ligne n’a pas confirmé le prestataire.
        Aucun bouton ne simule cette confirmation.
      </p>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(20rem,0.7fr)]">
        <section className="ledger-panel">
          <div className="ledger-panel__head">
            <div>
              <h2 className="ledger-panel__title">Moyens de paiement</h2>
              <p className="ledger-panel__desc">Saisissez des montants entiers en F CFA, sans décimale.</p>
            </div>
            <StatusBadge tone="sage">Reste : {remainingLabel}</StatusBadge>
          </div>
          <div className="ledger-panel__body">
            <form onSubmit={submit} className="space-y-4" noValidate>
              {rows.map((row, index) => (
                <fieldset key={index} className="ledger-subpanel">
                  <legend className="px-1 text-sm font-semibold text-ink">Moyen {index + 1}</legend>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <SelectField
                      id={`payment-method-${index}`}
                      label="Moyen"
                      value={row.method}
                      onChange={(event) => updateRow(index, { method: event.target.value as PaymentMethod })}
                      options={methodOptions}
                    />
                    <TextField
                      id={`payment-amount-${index}`}
                      label="Montant (F)"
                      type="number"
                      inputMode="numeric"
                      min={0}
                      step={1}
                      value={row.amountCents === 0 ? "" : row.amountCents}
                      onChange={(event) => updateRow(index, { amountCents: Number(event.target.value) })}
                      placeholder="0"
                    />
                    <div className="sm:col-span-2">
                      <TextField
                        id={`payment-reference-${index}`}
                        label="Référence"
                        value={row.reference}
                        onChange={(event) => updateRow(index, { reference: event.target.value })}
                        placeholder="Référence du reçu ou du terminal, sans données de carte"
                      />
                    </div>
                  </div>
                  {rows.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => removeRow(index)}
                      className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-pill px-3 text-sm font-semibold text-danger-ink hover:bg-danger-surface"
                      aria-label={`Retirer le moyen ${index + 1}`}
                    >
                      <XIcon className="h-4 w-4" />
                      Retirer ce moyen
                    </button>
                  ) : null}
                </fieldset>
              ))}

              <Button type="button" variant="secondary" onClick={addRow}>
                <PlusIcon className="h-4 w-4" />
                Ajouter un moyen
              </Button>

              {error ? (
                <p className="rounded-2xl bg-danger-surface px-4 py-3 text-sm font-medium text-danger-ink" role="alert">
                  {error}
                </p>
              ) : null}

              <Button type="submit" variant="primary" size="lg" fullWidth>
                Enregistrer la répartition
              </Button>
            </form>
          </div>
        </section>

        <div className="space-y-5">
          <section className="ledger-panel">
            <div className="ledger-panel__head">
              <div>
                <h2 className="ledger-panel__title">Paiements déjà liés</h2>
                <p className="ledger-panel__desc">Seuls les paiements confirmés réduisent le reste à encaisser.</p>
              </div>
            </div>
            <div className="ledger-panel__body space-y-3">
              {orderPayments.length === 0 ? (
                <p className="text-sm text-ink-soft">Aucun paiement enregistré pour cette commande.</p>
              ) : (
                orderPayments.map((payment) => (
                  <div key={payment.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2 last:border-0">
                    <span className="text-sm text-ink">
                      {paymentMethodLabel(payment.method)} ·{" "}
                      <span className="font-semibold tabular-nums">
                        {formatPaymentAmount(payment.amountCents, payment.currency)}
                      </span>
                    </span>
                    <StatusBadge tone={paymentStatusTone(payment.status)}>
                      {paymentStatusLabel(payment.status)}
                    </StatusBadge>
                  </div>
                ))
              )}
            </div>
          </section>

          {createdPayments.length > 0 ? (
            <section className="ledger-panel">
              <div className="ledger-panel__head">
                <div>
                  <h2 className="ledger-panel__title">Paiements créés</h2>
                  <p className="ledger-panel__desc">Enregistrés ici avec une protection anti-doublon.</p>
                </div>
                <CheckIcon className="h-5 w-5 text-forest-text" />
              </div>
              <div className="ledger-panel__body">
                <ul className="space-y-2">
                  {createdPayments.map((payment) => (
                    <li key={payment.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2 last:border-0">
                      <span className="text-sm font-semibold text-ink tabular-nums">
                        {formatPaymentAmount(payment.amountCents, payment.currency)} · {paymentMethodLabel(payment.method)}
                      </span>
                      <Link
                        href={`/finances/paiements/${payment.id}`}
                        className="inline-flex min-h-11 items-center gap-1 rounded-pill px-2 text-sm font-semibold text-brand hover:bg-brand-tint"
                      >
                        {payment.id}
                        <ArrowRightIcon className="h-4 w-4" />
                      </Link>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-xs leading-5 text-ink-soft">
                  Les paiements électroniques créés restent en attente de confirmation du prestataire.
                </p>
              </div>
            </section>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <Link
              href="/finances"
              className="inline-flex min-h-11 items-center gap-2 rounded-pill border border-border bg-surface px-4 text-sm font-semibold text-forest-text hover:bg-sage-pale"
            >
              <FinanceIcon className="h-4 w-4" />
              Retour à la caisse
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
