"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useLocalPayments } from "@/features/payments";
import { demoPayments } from "@/features/payments/services/demo-payments";
import { useLocalExpenses } from "@/features/expenses";
import { demoExpenses } from "@/features/expenses/services/demo-expenses";
import { useLocalCashSessions } from "@/features/cash";
import { demoCashSessions } from "@/features/cash/services/demo-cash-sessions";
import {
  buildFinancialMovements,
  financeDay,
  financialMovementsToCsv,
  financialSummary,
  formatFinanceDay,
  formatFinanceDateTime,
  movementDirectionLabel,
  movementKindLabel,
  movementStatusLabel,
  movementsBetween,
} from "../services/financial-rules";
import type { FinancialMovement } from "../types/financial.types";
import { formatXofAmount } from "@/shared/utils/formatPrice";
import {
  AlertIcon,
  ArrowRightIcon,
  DownloadIcon,
  FinanceIcon,
  ReportIcon,
} from "@/shared/components/icons";
import {
  Button,
  DemoNote,
  EmptyState,
  LedgerFigure,
  LedgerSection,
  SignalStrip,
  StatusBadge,
  TextField,
} from "@/shared/components/ui";

const statusTones: Record<FinancialMovement["status"], "success" | "warning" | "danger" | "lavender"> = {
  CONFIRME: "success",
  EN_ATTENTE: "warning",
  ANNULE: "danger",
  REMBOURSE: "lavender",
};

function defaultFrom(): string {
  const date = new Date();
  date.setDate(date.getDate() - 30);
  return financeDay(date);
}

function downloadCsv(movements: readonly FinancialMovement[], from: string, to: string) {
  const csv = financialMovementsToCsv(movements);
  const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `restaumanager-mouvements-${from}-${to}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function FinancialHistory() {
  const { payments, corrections } = useLocalPayments();
  const expenses = useLocalExpenses();
  const cashSessions = useLocalCashSessions();
  const to = financeDay();
  const [from, setFrom] = useState(defaultFrom);
  const [toDate, setToDate] = useState(to);
  const [feedback, setFeedback] = useState("");

  const allPayments = useMemo(() => [...payments, ...demoPayments], [payments]);
  const allExpenses = useMemo(() => [...expenses, ...demoExpenses()], [expenses]);
  const allSessions = useMemo(
    () => [...cashSessions, ...demoCashSessions],
    [cashSessions],
  );

  const movements = useMemo(
    () =>
      buildFinancialMovements({
        payments: allPayments,
        corrections,
        expenses: allExpenses,
        cashSessions: allSessions,
      }),
    [allPayments, corrections, allExpenses, allSessions],
  );
  const summary = useMemo(
    () =>
      financialSummary({
        payments: allPayments,
        corrections,
        expenses: allExpenses,
        cashSessions: allSessions,
      }),
    [allPayments, corrections, allExpenses, allSessions],
  );
  const visible = useMemo(
    () => (from && toDate ? movementsBetween(movements, from, toDate) : movements),
    [movements, from, toDate],
  );

  return (
    <div className="space-y-10">
      <header className="grid gap-6 border-b-2 border-ink pb-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <p className="eyebrow text-brand page-reveal__item" style={{ animationDelay: "60ms" }}>Finances · FIN-07</p>
          <h1 className="mt-2 max-w-3xl font-display text-4xl leading-[1.05] text-ink sm:text-5xl page-reveal__item" style={{ animationDelay: "130ms" }}>
            Tous les mouvements, dans l&apos;ordre où ils comptent.
          </h1>
          <p className="mt-4 max-w-2xl text-sm text-ink-soft page-reveal__item" style={{ animationDelay: "200ms" }}>
            Encaissements, corrections, dépenses et écarts de caisse sont réunis dans un registre
            unique. Une ligne annulée reste visible et cesse simplement de peser sur le solde.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3 page-reveal__item" style={{ animationDelay: "260ms" }}>
            <DemoNote />
            <span className="text-xs text-ink-soft">
              Les montants restent en F CFA entiers, sans décimale.
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-3 page-reveal__item" style={{ animationDelay: "300ms" }}>
          <Link
            href="/finances/depenses"
            className="inline-flex min-h-12 items-center gap-2 rounded-pill border border-ink px-5 text-sm font-semibold text-ink transition-colors hover:bg-inset"
          >
            Dépenses
          </Link>
          <Link
            href="/rapports/financier"
            className="inline-flex min-h-12 items-center gap-2 rounded-pill bg-terracotta px-5 text-sm font-semibold text-white shadow-float transition-colors hover:bg-terracotta-strong"
          >
            <ReportIcon className="h-5 w-5" />
            Rapport financier
          </Link>
        </div>
      </header>

      <div className="grid gap-8 border-y border-border py-6 sm:grid-cols-2 xl:grid-cols-4">
        <LedgerFigure
          value={formatXofAmount(summary.confirmedIncomeCents)}
          label="Encaissements confirmés"
          note="Caisse et prestataires vérifiés."
          tone="success"
        />
        <LedgerFigure
          value={formatXofAmount(summary.expenseCents)}
          label="Dépenses actives"
          note="Lignes annulées exclues."
          tone="warning"
        />
        <LedgerFigure
          value={formatXofAmount(summary.correctionCents)}
          label="Corrections"
          note="Annulations et remboursements tracés."
          tone={summary.correctionCents > 0 ? "danger" : "neutral"}
        />
        <LedgerFigure
          value={formatXofAmount(summary.netCents)}
          label="Solde du registre"
          note="Encaissé moins corrigé moins dépensé."
          tone={summary.netCents >= 0 ? "success" : "danger"}
        />
      </div>

      <div className="grid gap-6 border-b border-border pb-5 sm:grid-cols-2 lg:grid-cols-[repeat(2,minmax(0,12rem))_minmax(0,1fr)] lg:items-end">
        <TextField
          id="finance-from"
          label="Du"
          type="date"
          value={from}
          onChange={(event) => setFrom(event.target.value)}
        />
        <TextField
          id="finance-to"
          label="Au"
          type="date"
          value={toDate}
          onChange={(event) => setToDate(event.target.value)}
        />
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2 lg:justify-end">
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setFrom(financeDay(new Date(Date.now() - 30 * 24 * 60 * 60_000)));
              setToDate(financeDay());
              setFeedback("");
            }}
          >
            Trente derniers jours
          </Button>
          <Button
            type="button"
            onClick={() => {
              downloadCsv(visible, from, toDate);
              setFeedback(
                `${visible.length} mouvement${visible.length > 1 ? "s" : ""} exporté${
                  visible.length > 1 ? "s" : ""
                } en CSV local. Rien n'est envoyé.`,
              );
            }}
            disabled={visible.length === 0}
          >
            <DownloadIcon className="h-4 w-4" />
            Exporter la période
          </Button>
        </div>
      </div>

      {feedback ? (
        <p
          role="status"
          className="rounded-2xl bg-sage-pale px-4 py-3 text-sm font-semibold text-forest-strong"
        >
          {feedback}
        </p>
      ) : null}

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(18rem,0.8fr)]">
        <LedgerSection
          index="01"
          eyebrow="Registre"
          title={`${visible.length} mouvement${visible.length > 1 ? "s" : ""}`}
          description={`Du ${formatFinanceDay(from)} au ${formatFinanceDay(toDate)}.`}
        >
          {visible.length === 0 ? (
            <EmptyState
              icon={<FinanceIcon className="h-8 w-8" />}
              title="Aucun mouvement sur cette période"
              description="Élargissez les dates ou vérifiez qu'une caisse a été clôturée."
            />
          ) : (
            <ol className="divide-y divide-border/70">
              {visible.map((movement) => (
                <li key={movement.id} className="py-4">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge tone={statusTones[movement.status]}>
                          {movementStatusLabel(movement.status)}
                        </StatusBadge>
                        <StatusBadge tone="neutral">{movementKindLabel(movement.kind)}</StatusBadge>
                        {movement.origin === "demo" ? (
                          <StatusBadge tone="lavender">Exemple</StatusBadge>
                        ) : null}
                      </div>
                      <p className="mt-2 font-display text-xl text-ink">{movement.label}</p>
                      <p className="mt-1 text-sm text-ink-soft">{movement.detail}</p>
                      <p className="mt-1 text-xs text-ink-soft">
                        {formatFinanceDateTime(movement.at)} ·{" "}
                        {movementDirectionLabel(movement.direction)}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                      <p
                        className={`font-display text-xl tabular-nums ${
                          movement.direction === "NEUTRE" ? "text-ink-soft" : "text-ink"
                        }`}
                      >
                        {movement.direction === "SORTIE" ? "−" : ""}
                        {formatXofAmount(movement.amountCents)}
                      </p>
                      {movement.href ? (
                        <Link
                          href={movement.href}
                          className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-forest hover:underline"
                        >
                          Voir le détail
                          <ArrowRightIcon className="h-3.5 w-3.5" />
                        </Link>
                      ) : null}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </LedgerSection>

        <aside className="space-y-8">
          <LedgerSection index="02" eyebrow="Moyens" title="Encaissements confirmés">
            <dl className="space-y-2">
              {summary.byMethod.length === 0 ? (
                <p className="text-sm text-ink-soft">Aucun paiement enregistré.</p>
              ) : (
                summary.byMethod.map((method) => (
                  <div
                    key={method.method}
                    className="flex justify-between gap-3 border-b border-border/60 pb-2 text-sm"
                  >
                    <dt className="text-ink-soft">
                      {method.label}
                      {method.pendingCents > 0 ? (
                        <span className="block text-xs text-warning-ink">
                          dont {formatXofAmount(method.pendingCents)} en attente
                        </span>
                      ) : null}
                    </dt>
                    <dd className="font-semibold text-ink tabular-nums">
                      {formatXofAmount(method.confirmedCents)}
                    </dd>
                  </div>
                ))
              )}
            </dl>
          </LedgerSection>

          <LedgerSection index="03" eyebrow="Contrôles" title="Écarts et annulations">
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-ink-soft">Écart de caisse cumulé</dt>
                <dd className="font-semibold text-ink tabular-nums">
                  {summary.cashDifferenceCents > 0 ? "+" : ""}
                  {formatXofAmount(summary.cashDifferenceCents)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-soft">Dépenses annulées</dt>
                <dd className="font-semibold text-ink tabular-nums">
                  {formatXofAmount(summary.cancelledExpenseCents)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-soft">Paiements en attente</dt>
                <dd className="font-semibold text-ink tabular-nums">
                  {formatXofAmount(summary.pendingCents)}
                </dd>
              </div>
            </dl>
          </LedgerSection>

          <SignalStrip label="Registre indicatif" tone="warning">
            <span className="inline-flex items-start gap-2">
              <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
              Ces lignes viennent de cet appareil et des exemples. Le registre comptable
              définitif sera tenu par la version en ligne, avec une séparation par restaurant et un journal d&apos;audit.
            </span>
          </SignalStrip>

          <Link
            href="/rapports/financier"
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-pill border border-border bg-surface px-4 text-sm font-semibold text-forest hover:bg-sage-pale"
          >
            Lire le rapport financier
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </aside>
      </div>
    </div>
  );
}
