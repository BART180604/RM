"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useLocalPayments } from "@/features/payments/hooks/use-local-payments";
import { demoPayments } from "@/features/payments/services/demo-payments";
import { saveCorrection } from "@/features/payments/services/local-payments";
import { paymentStatusLabel, paymentStatusTone } from "@/features/payments/services/payment-labels";
import {
  calculateCorrectedCents,
  createPaymentCorrection,
  formatPaymentAmount,
  paymentMethodLabel,
} from "@/features/payments/services/payment-rules";
import type { CorrectionKind } from "@/features/payments/types/payments.types";
import { AlertIcon, ArrowRightIcon, CheckIcon, FinanceIcon } from "@/shared/components/icons";
import {
  Button,
  DemoNote,
  EditorialHeader,
  EmptyState,
  SelectField,
  StatusBadge,
  TextAreaField,
  TextField,
} from "@/shared/components/ui";

const correctionOptions: { value: CorrectionKind; label: string }[] = [
  { value: "ANNULATION", label: "Annulation" },
  { value: "REMBOURSEMENT", label: "Remboursement" },
];

let fallbackCounter = 0;

function localId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  fallbackCounter += 1;
  return `${prefix}-${Date.now()}-${fallbackCounter}`;
}

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Africa/Porto-Novo",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

function correctionLabel(kind: CorrectionKind): string {
  return correctionOptions.find((option) => option.value === kind)?.label ?? kind;
}

export function PaymentDetail({ paymentId }: { paymentId: string }) {
  const { payments, corrections } = useLocalPayments();
  const [kind, setKind] = useState<CorrectionKind>("ANNULATION");
  const [amountCents, setAmountCents] = useState("");
  const [reason, setReason] = useState("");
  const [author, setAuthor] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const payment = [...payments, ...demoPayments].find((item) => item.id === paymentId) ?? null;

  if (!payment) {
    return (
      <EmptyState
        icon={<AlertIcon className="h-8 w-8" />}
        title="Paiement introuvable"
        description="Sélectionnez un paiement depuis la caisse ou l’encaissement de la commande."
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

  const paymentCorrections = corrections.filter((correction) => correction.paymentId === payment.id);
  const correctedCents = calculateCorrectedCents(payment, paymentCorrections);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!payment) {
      return;
    }
    setError("");
    setSuccess("");
    try {
      const correction = createPaymentCorrection({
        id: localId("CORR-LOCAL"),
        payment,
        kind,
        amountCents: Number(amountCents),
        reason,
        author,
        createdAt: new Date().toISOString(),
      });
      saveCorrection(correction);
      setAmountCents("");
      setReason("");
      setSuccess("Correction enregistrée dans l’historique.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "La correction n’a pas pu être enregistrée.");
    }
  }

  return (
    <div className="space-y-6">
      <EditorialHeader
        kicker="Caisse · paiement"
        title={`Paiement ${payment.id}`}
        description="Détail du paiement et corrections tracées, sans suppression de la transaction d'origine."
      />

      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border/70 pb-5">
        <div className="page-reveal__item" style={{ animationDelay: "280ms" }}>
          <p className="detail-focus-kicker"><span className="dashboard-focus-pulse" aria-hidden="true" />Montant enregistré</p>
          <p className="detail-focus-number mt-2">{formatPaymentAmount(payment.amountCents, payment.currency)}</p>
          <p className="mt-2 text-sm text-ink-soft">{payment.orderLabel} · {paymentMethodLabel(payment.method)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 page-reveal__item" style={{ animationDelay: "340ms" }}>
          <DemoNote />
          <StatusBadge tone={paymentStatusTone(payment.status)}>{paymentStatusLabel(payment.status)}</StatusBadge>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(20rem,0.8fr)]">
        <div className="space-y-5">
          <section className="ledger-panel">
            <div className="ledger-panel__head">
              <div>
                <h2 className="ledger-panel__title">Transaction</h2>
                <p className="ledger-panel__desc">Le montant est enregistré en unités entières.</p>
              </div>
              <StatusBadge tone={paymentStatusTone(payment.status)}>
                {paymentStatusLabel(payment.status)}
              </StatusBadge>
            </div>
            <div className="ledger-panel__body">
              <dl className="grid gap-3 sm:grid-cols-2">
                <div className="ledger-panel__inset">
                  <dt className="eyebrow text-ink-soft">Moyen</dt>
                  <dd className="mt-2 text-sm font-semibold text-ink">{paymentMethodLabel(payment.method)}</dd>
                </div>
                <div className="ledger-panel__inset">
                  <dt className="eyebrow text-ink-soft">Montant</dt>
                  <dd className="mt-2 font-display text-xl text-forest-text tabular-nums">
                    {formatPaymentAmount(payment.amountCents, payment.currency)}
                  </dd>
                </div>
                <div className="ledger-panel__inset">
                  <dt className="eyebrow text-ink-soft">Référence</dt>
                  <dd className="mt-2 break-all text-sm font-semibold text-ink">{payment.reference || "—"}</dd>
                </div>
                <div className="ledger-panel__inset">
                  <dt className="eyebrow text-ink-soft">Commande</dt>
                  <dd className="mt-2 text-sm font-semibold text-ink">{payment.orderLabel}</dd>
                </div>
                <div className="ledger-panel__inset sm:col-span-2">
                  <dt className="eyebrow text-ink-soft">Protection anti-doublon</dt>
                  <dd className="mt-2 break-all text-sm font-semibold text-ink">{payment.idempotencyKey}</dd>
                </div>
              </dl>
              <p className="mt-4 text-xs leading-5 text-ink-soft">
                Le paiement d’origine est conservé. Aucun bouton ne confirme un paiement électronique non vérifié.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link
                  href={`/finances/encaissement/${payment.orderId}`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-pill px-3 text-sm font-semibold text-brand hover:bg-brand-tint"
                >
                  Voir l’encaissement
                  <ArrowRightIcon className="h-4 w-4" />
                </Link>
                <Link
                  href={`/finances/paiements/${payment.id}/recu`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-pill border border-border px-3 text-sm font-semibold text-forest-text hover:bg-sage-pale"
                >
                  Reçu imprimable
                </Link>
              </div>
            </div>
          </section>

          <section className="ledger-panel">
            <div className="ledger-panel__head">
              <div>
                <h2 className="ledger-panel__title">Historique du paiement</h2>
                <p className="ledger-panel__desc">Événements conservés dans l’ordre d’enregistrement.</p>
              </div>
            </div>
            <div className="ledger-panel__body">
              <ol className="space-y-3">
                {payment.history.map((event) => (
                  <li key={event.id} className="border-l-2 border-border pl-4">
                    <p className="text-sm font-semibold text-ink">{event.label}</p>
                    <p className="mt-1 text-xs leading-5 text-ink-soft">{event.detail}</p>
                    <p className="mt-1 text-xs text-ink-soft">{formatDate(event.createdAt)}</p>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          <section className="ledger-panel">
            <div className="ledger-panel__head">
              <div>
                <h2 className="ledger-panel__title">Corrections</h2>
                <p className="ledger-panel__desc">Annulations et remboursements tracés avec auteur et motif.</p>
              </div>
              <StatusBadge tone="sage">{paymentCorrections.length} correction{paymentCorrections.length > 1 ? "s" : ""}</StatusBadge>
            </div>
            <div className="ledger-panel__body space-y-3">
              <p className="rounded-2xl bg-sage-pale px-4 py-3 text-sm font-semibold text-forest-strong-text">
                Paiement d’origine conservé · cumul corrigé : {formatPaymentAmount(correctedCents, payment.currency)}
              </p>
              {paymentCorrections.length === 0 ? (
                <p className="text-sm text-ink-soft">Aucune correction enregistrée pour ce paiement.</p>
              ) : (
                <ul className="space-y-3">
                  {paymentCorrections.map((correction) => (
                    <li key={correction.id} className="ledger-subpanel">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-bold text-ink">{correctionLabel(correction.kind)}</p>
                        <p className="font-display text-lg text-forest-text tabular-nums">
                          {formatPaymentAmount(correction.amountCents, correction.currency)}
                        </p>
                      </div>
                      <p className="mt-2 text-sm text-ink">{correction.reason}</p>
                      <p className="mt-1 text-xs text-ink-soft">
                        {correction.author} · {formatDate(correction.createdAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>

        <aside className="space-y-5 xl:sticky xl:top-24 xl:self-start">
          <section className="ledger-panel">
            <div className="ledger-panel__head">
              <div>
                <h2 className="ledger-panel__title">Nouvelle correction</h2>
                <p className="ledger-panel__desc">Saisissez un montant entier inférieur ou égal au paiement d’origine.</p>
              </div>
            </div>
            <div className="ledger-panel__body">
              <form onSubmit={submit} className="space-y-4" noValidate>
                <SelectField
                  id="correction-kind"
                  label="Type de correction"
                  value={kind}
                  onChange={(event) => setKind(event.target.value as CorrectionKind)}
                  options={correctionOptions}
                />
                <TextField
                  id="correction-amount"
                  label="Montant corrigé (F)"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  value={amountCents}
                  onChange={(event) => setAmountCents(event.target.value)}
                  placeholder="0"
                />
                <TextAreaField
                  id="correction-reason"
                  label="Motif"
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  placeholder="Ex. : erreur de saisie validée par le responsable"
                  required
                />
                <TextField
                  id="correction-author"
                  label="Auteur"
                  value={author}
                  onChange={(event) => setAuthor(event.target.value)}
                  placeholder="Nom de la personne"
                  required
                />

                {error ? (
                  <p className="rounded-2xl bg-danger-surface px-4 py-3 text-sm font-medium text-danger-ink" role="alert">
                    {error}
                  </p>
                ) : null}
                {success ? (
                  <p className="flex items-start gap-2 rounded-2xl bg-sage-pale px-4 py-3 text-sm font-semibold text-forest-strong-text" role="status">
                    <CheckIcon className="h-5 w-5" />
                    {success}
                  </p>
                ) : null}

                <Button type="submit" variant="primary" size="lg" fullWidth>
                  Enregistrer la correction
                </Button>
              </form>
            </div>
          </section>

          <Link
            href="/finances"
            className="inline-flex min-h-11 items-center gap-2 rounded-pill border border-border bg-surface px-4 text-sm font-semibold text-forest-text hover:bg-sage-pale"
          >
            <FinanceIcon className="h-4 w-4" />
            Retour à la caisse
          </Link>
        </aside>
      </div>
    </div>
  );
}
