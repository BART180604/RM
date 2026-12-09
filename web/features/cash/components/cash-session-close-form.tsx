"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useLocalCashSessions } from "@/features/cash/hooks/use-local-cash-sessions";
import { cashStatusLabel, cashStatusTone } from "@/features/cash/services/cash-labels";
import {
  addCashMovement,
  calculateTheoreticalCents,
  closeCashSession,
  formatCashDifference,
} from "@/features/cash/services/cash-rules";
import { demoCashSessions } from "@/features/cash/services/demo-cash-sessions";
import { saveCashSession } from "@/features/cash/services/local-cash-sessions";
import type { CashMovementKind, CashSession } from "@/features/cash/types/cash.types";
import { useLocalPayments } from "@/features/payments/hooks/use-local-payments";
import { demoPayments } from "@/features/payments/services/demo-payments";
import { ArrowRightIcon, CheckIcon, FinanceIcon } from "@/shared/components/icons";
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
import { formatXofAmount } from "@/shared/utils/formatPrice";

const movementKindOptions: { value: CashMovementKind; label: string }[] = [
  { value: "ENTREE", label: "Entrée" },
  { value: "SORTIE", label: "Sortie" },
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

function movementKindLabel(kind: CashMovementKind): string {
  return movementKindOptions.find((option) => option.value === kind)?.label ?? kind;
}

export function CashSessionCloseForm() {
  const sessions = useLocalCashSessions();
  const { payments: localPayments } = useLocalPayments();
  const [countedAmount, setCountedAmount] = useState("");
  const [justification, setJustification] = useState("");
  const [movementLabel, setMovementLabel] = useState("");
  const [movementAmount, setMovementAmount] = useState("");
  const [movementKind, setMovementKind] = useState<CashMovementKind>("ENTREE");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [closedSession, setClosedSession] = useState<CashSession | null>(null);

  const session = [...sessions, ...demoCashSessions].find((item) => item.status === "OUVERTE") ?? null;
  const visibleSession = closedSession ?? session;

  if (!visibleSession) {
    return (
      <EmptyState
        icon={<FinanceIcon className="h-8 w-8" />}
        title="Aucune caisse ouverte"
        description="Ouvrez une session avant d’enregistrer un mouvement ou la clôture."
        action={
          <Link
            href="/finances/ouverture"
            className="inline-flex min-h-11 items-center rounded-pill bg-forest px-5 text-sm font-semibold text-white"
          >
            Ouvrir la caisse
          </Link>
        }
      />
    );
  }

  const cashPaymentsCents = [...localPayments, ...demoPayments]
    .filter((payment) => payment.method === "especes" && payment.status === "CONFIRME_CAISSE")
    .reduce((total, payment) => total + payment.amountCents, 0);

  let theoreticalCents: number | null = closedSession?.theoreticalAmountCents ?? null;
  let calculationError = "";
  if (theoreticalCents === null && session) {
    try {
      theoreticalCents = calculateTheoreticalCents(session, cashPaymentsCents);
    } catch (caught) {
      calculationError = caught instanceof Error ? caught.message : "Le solde théorique n’a pas pu être calculé.";
    }
  }

  const differenceCents = closedSession?.differenceCents;
  const differenceLabel =
    typeof differenceCents === "number"
      ? formatCashDifference(differenceCents, visibleSession.currency)
      : null;

  function submitMovement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (!session || closedSession) {
      return;
    }
    try {
      const updated = addCashMovement(session, {
        id: localId("MOUV-LOCAL"),
        label: movementLabel,
        kind: movementKind,
        amountCents: Number(movementAmount),
        createdAt: new Date().toISOString(),
      });
      saveCashSession(updated);
      setMovementLabel("");
      setMovementAmount("");
      setSuccess("Mouvement ajouté à l’historique de caisse.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Le mouvement n’a pas pu être enregistré.");
    }
  }

  function submitClose(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (!session || closedSession) {
      return;
    }
    try {
      const closed = closeCashSession({
        session,
        cashPaymentsCents,
        countedAmountCents: Number(countedAmount),
        justification,
        closedAt: new Date().toISOString(),
      });
      saveCashSession(closed);
      setClosedSession(closed);
      setSuccess("Caisse clôturée. L’historique et le paiement d’origine sont conservés.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "La clôture n’a pas pu être enregistrée.");
    }
  }

  return (
    <div className="space-y-6">
      <EditorialHeader
        kicker="Caisse · clôture"
        title="Clôturer la caisse"
        description="Comparez le montant compté au solde théorique et justifiez tout écart par écrit."
      />

      <div className="flex flex-wrap items-center gap-3">
        <DemoNote />
        <StatusBadge tone={cashStatusTone(visibleSession)}>{cashStatusLabel(visibleSession)}</StatusBadge>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(20rem,0.8fr)]">
        <div className="space-y-5">
          <section className="ledger-panel">
            <div className="ledger-panel__head">
              <div>
                <h2 className="ledger-panel__title">Solde théorique</h2>
                <p className="ledger-panel__desc">Fond initial, mouvements et espèces confirmées caisse.</p>
              </div>
              <StatusBadge tone={cashStatusTone(visibleSession)}>{cashStatusLabel(visibleSession)}</StatusBadge>
            </div>
            <div className="ledger-panel__body">
              <dl className="grid gap-3 sm:grid-cols-3">
                <div className="ledger-panel__inset">
                  <dt className="eyebrow text-ink-soft">Fond initial</dt>
                  <dd className="mt-2 font-display text-xl text-ink tabular-nums">
                    {formatXofAmount(visibleSession.openingAmountCents, visibleSession.currency)}
                  </dd>
                </div>
                <div className="ledger-panel__inset">
                  <dt className="eyebrow text-ink-soft">Espèces confirmées</dt>
                  <dd className="mt-2 font-display text-xl text-ink tabular-nums">
                    {formatXofAmount(cashPaymentsCents, "XOF")}
                  </dd>
                </div>
                <div className="ledger-panel__inset">
                  <dt className="eyebrow text-ink-soft">Théorique</dt>
                  <dd className="mt-2 font-display text-xl text-forest-text tabular-nums">
                    {theoreticalCents === null ? "Indisponible" : formatXofAmount(theoreticalCents, visibleSession.currency)}
                  </dd>
                </div>
              </dl>
              {calculationError ? (
                <p className="mt-3 rounded-2xl bg-danger-surface px-4 py-3 text-sm font-medium text-danger-ink" role="alert">
                  {calculationError}
                </p>
              ) : null}
              {differenceLabel ? (
                <p className="mt-3 rounded-2xl bg-sage-pale px-4 py-3 text-sm font-semibold text-forest-strong-text">
                  {differenceLabel}
                </p>
              ) : null}
            </div>
          </section>

          <section className="ledger-panel">
            <div className="ledger-panel__head">
              <div>
                <h2 className="ledger-panel__title">Historique des mouvements</h2>
                <p className="ledger-panel__desc">Les mouvements restent conservés après la clôture.</p>
              </div>
              <StatusBadge tone="neutral">
                {visibleSession.movements.length} mouvement{visibleSession.movements.length > 1 ? "s" : ""}
              </StatusBadge>
            </div>
            <div className="ledger-panel__body">
              {visibleSession.movements.length === 0 ? (
                <p className="text-sm text-ink-soft">Aucun mouvement enregistré.</p>
              ) : (
                <ul className="space-y-2">
                  {visibleSession.movements.map((movement) => (
                    <li key={movement.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2 last:border-0">
                      <span className="text-sm text-ink">
                        {movementKindLabel(movement.kind)} · {movement.label}
                      </span>
                      <span className="text-sm font-semibold text-forest-text tabular-nums">
                        {formatXofAmount(movement.amountCents, visibleSession.currency)}
                      </span>
                      <span className="text-xs text-ink-soft">{formatDate(movement.createdAt)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {session && !closedSession ? (
            <section className="ledger-panel">
              <div className="ledger-panel__head">
                <div>
                  <h2 className="ledger-panel__title">Mouvement de caisse</h2>
                  <p className="ledger-panel__desc">Entrée ou sortie de fond, enregistrée ici avec son motif.</p>
                </div>
              </div>
              <div className="ledger-panel__body">
                <form onSubmit={submitMovement} className="grid gap-3 sm:grid-cols-2" noValidate>
                  <TextField
                    id="cash-movement-label"
                    label="Motif"
                    value={movementLabel}
                    onChange={(event) => setMovementLabel(event.target.value)}
                    placeholder="Ex. : rendu de monnaie"
                  />
                  <SelectField
                    id="cash-movement-kind"
                    label="Sens"
                    value={movementKind}
                    onChange={(event) => setMovementKind(event.target.value as CashMovementKind)}
                    options={movementKindOptions}
                  />
                  <TextField
                    id="cash-movement-amount"
                    label="Montant (F)"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1}
                    value={movementAmount}
                    onChange={(event) => setMovementAmount(event.target.value)}
                    placeholder="0"
                  />
                  <div className="flex items-end">
                    <Button type="submit" variant="secondary" fullWidth>
                      Ajouter le mouvement
                    </Button>
                  </div>
                </form>
              </div>
            </section>
          ) : null}
        </div>

        <aside className="space-y-5 xl:sticky xl:top-24 xl:self-start">
          <section className="ledger-panel">
            <div className="ledger-panel__head">
              <div>
                <h2 className="ledger-panel__title">Comptage final</h2>
                <p className="ledger-panel__desc">Saisissez le montant compté, entier, puis validez la clôture.</p>
              </div>
            </div>
            <div className="ledger-panel__body">
              {session && !closedSession ? (
                <form onSubmit={submitClose} className="space-y-4" noValidate>
                  <TextField
                    id="cash-counted-amount"
                    label="Montant compté (F)"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1}
                    value={countedAmount}
                    onChange={(event) => setCountedAmount(event.target.value)}
                    placeholder="0"
                  />
                  <TextAreaField
                    id="cash-justification"
                    label="Justification"
                    hint="Obligatoire si le montant compté diffère du théorique."
                    value={justification}
                    onChange={(event) => setJustification(event.target.value)}
                    placeholder="Expliquez l’écart constaté"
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
                    Clôturer la caisse
                  </Button>
                </form>
              ) : (
                <div className="space-y-4">
                  <p className="text-sm font-semibold text-ink">Clôture enregistrée ici.</p>
                  <p className="text-sm text-ink-soft">
                    {closedSession?.closedAt ? formatDate(closedSession.closedAt) : ""}
                  </p>
                  {differenceLabel ? (
                    <p className="font-display text-xl text-forest-text">{differenceLabel}</p>
                  ) : null}
                  <Link
                    href="/finances"
                    className="inline-flex min-h-12 items-center gap-2 rounded-pill border border-border bg-surface px-5 text-sm font-semibold text-forest-text hover:bg-sage-pale"
                  >
                    <FinanceIcon className="h-4 w-4" />
                    Retour aux finances
                    <ArrowRightIcon className="h-4 w-4" />
                  </Link>
                </div>
              )}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
