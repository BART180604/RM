"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useLocalPayments } from "@/features/payments";
import { demoPayments } from "@/features/payments/services/demo-payments";
import { useLocalExpenses } from "@/features/expenses";
import { demoExpenses } from "@/features/expenses/services/demo-expenses";
import {
  expenseCategories,
  expenseCategoryLabels,
  expenseTotals,
  expensesBetween,
} from "@/features/expenses/services/expense-rules";
import { useLocalCashSessions } from "@/features/cash";
import { demoCashSessions } from "@/features/cash/services/demo-cash-sessions";
import {
  buildFinancialMovements,
  financeDay,
  financialMovementsToCsv,
  financialSummary,
  formatFinanceDay,
  movementsBetween,
} from "../services/financial-rules";
import { formatXofAmount } from "@/shared/utils/formatPrice";
import { AlertIcon, DownloadIcon } from "@/shared/components/icons";
import {
  Button,
  DemoNote,
  LedgerFigure,
  LedgerSection,
  SignalStrip,
  StatusBadge,
  TextField,
} from "@/shared/components/ui";

function downloadCsv(content: string, filename: string) {
  const blob = new Blob([`\uFEFF${content}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function summaryCsv(
  from: string,
  to: string,
  summary: ReturnType<typeof financialSummary>,
  categories: { label: string; amountCents: number; count: number }[],
): string {
  const lines = [
    ["Rapport financier indicatif", `${from} au ${to}`],
    ["Encaissements confirmés", summary.confirmedIncomeCents],
    ["Paiements en attente", summary.pendingCents],
    ["Corrections", summary.correctionCents],
    ["Dépenses actives", summary.expenseCents],
    ["Dépenses annulées", summary.cancelledExpenseCents],
    ["Écart de caisse cumulé", summary.cashDifferenceCents],
    ["Solde du registre", summary.netCents],
    [],
    ["Moyen", "Confirmé", "En attente", "Nombre"],
    ...summary.byMethod.map((method) => [
      method.label,
      method.confirmedCents,
      method.pendingCents,
      method.count,
    ]),
    [],
    ["Catégorie de dépense", "Montant", "Lignes"],
    ...categories.map((category) => [category.label, category.amountCents, category.count]),
  ];
  return lines.map((line) => line.join(";")).join("\r\n");
}

export function FinancialReport() {
  const { payments, corrections } = useLocalPayments();
  const expenses = useLocalExpenses();
  const cashSessions = useLocalCashSessions();
  const [from, setFrom] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() - 30);
    return financeDay(date);
  });
  const [to, setTo] = useState(() => financeDay());
  const [feedback, setFeedback] = useState("");

  const input = useMemo(
    () => ({
      payments: [...payments, ...demoPayments],
      corrections,
      expenses: [...expenses, ...demoExpenses()],
      cashSessions: [...cashSessions, ...demoCashSessions],
    }),
    [payments, corrections, expenses, cashSessions],
  );

  const periodInput = useMemo(() => {
    const inPeriod = (value: string) => {
      const day = financeDay(value);
      return day >= from && day <= to;
    };
    return {
      payments: input.payments.filter((payment) =>
        inPeriod(payment.confirmedAt ?? payment.createdAt),
      ),
      corrections: input.corrections.filter((correction) => inPeriod(correction.createdAt)),
      expenses: expensesBetween(input.expenses, from, to),
      cashSessions: input.cashSessions.filter((session) =>
        inPeriod(session.closedAt ?? session.openedAt),
      ),
    };
  }, [input, from, to]);

  const summary = useMemo(() => financialSummary(periodInput), [periodInput]);
  const periodTotals = useMemo(
    () => expenseTotals(expensesBetween(periodInput.expenses, from, to)),
    [periodInput.expenses, from, to],
  );
  const periodMovements = useMemo(
    () => movementsBetween(buildFinancialMovements(periodInput), from, to),
    [periodInput, from, to],
  );

  const categories = expenseCategories
    .map((category) => ({
      key: category,
      label: expenseCategoryLabels[category],
      amountCents: periodTotals.byCategory[category],
      count: periodInput.expenses.filter(
        (expense) => expense.category === category && expense.status === "ENREGISTREE",
      ).length,
    }))
    .filter((category) => category.amountCents > 0);

  return (
    <div className="space-y-10">
      <header className="grid gap-6 border-b-2 border-ink pb-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <p className="eyebrow text-brand">Analyses · ANA-05</p>
          <h1 className="mt-2 max-w-3xl font-display text-4xl leading-[1.05] text-ink sm:text-5xl">
            Lire une période, pas un chiffre isolé.
          </h1>
          <p className="mt-4 max-w-2xl text-sm text-ink-soft">
            Ce rapport rapproche encaissements, corrections, dépenses et écarts de caisse sur une
            période choisie. Il ne remplace ni la comptabilité ni une clôture de caisse.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <DemoNote />
            <span className="text-xs text-ink-soft">Montants entiers en F CFA, fuseau Porto-Novo.</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/finances/historique"
            className="inline-flex min-h-12 items-center gap-2 rounded-pill border border-ink px-5 text-sm font-semibold text-ink transition-colors hover:bg-inset"
          >
            Historique
          </Link>
          <Link
            href="/rapports/exports"
            className="inline-flex min-h-12 items-center gap-2 rounded-pill bg-terracotta px-5 text-sm font-semibold text-white shadow-float transition-colors hover:bg-terracotta-strong"
          >
            <DownloadIcon className="h-5 w-5" />
            Exports
          </Link>
        </div>
      </header>

      <div className="grid gap-6 border-b border-border pb-5 sm:grid-cols-2 lg:grid-cols-[repeat(2,minmax(0,12rem))_minmax(0,1fr)] lg:items-end">
        <TextField
          id="report-from"
          label="Début de période"
          type="date"
          value={from}
          onChange={(event) => setFrom(event.target.value)}
        />
        <TextField
          id="report-to"
          label="Fin de période"
          type="date"
          value={to}
          onChange={(event) => setTo(event.target.value)}
        />
        <div className="flex flex-wrap gap-3 sm:col-span-2 lg:justify-end">
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              downloadCsv(
                financialMovementsToCsv(periodMovements),
                `restaumanager-mouvements-${from}-${to}.csv`,
              );
              setFeedback("Mouvements exportés en CSV local. Rien n'est envoyé.");
            }}
            disabled={periodMovements.length === 0}
          >
            <DownloadIcon className="h-4 w-4" />
            Mouvements
          </Button>
          <Button
            type="button"
            onClick={() => {
              downloadCsv(
                summaryCsv(from, to, summary, categories),
                `restaumanager-rapport-${from}-${to}.csv`,
              );
              setFeedback("Synthèse exportée en CSV local. Rien n'est envoyé.");
            }}
          >
            <DownloadIcon className="h-4 w-4" />
            Synthèse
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

      <div className="grid gap-8 border-y border-border py-6 sm:grid-cols-2 xl:grid-cols-4">
        <LedgerFigure
          value={formatXofAmount(summary.confirmedIncomeCents)}
          label="Encaissements confirmés"
          note="Sur la période choisie."
          tone="success"
        />
        <LedgerFigure
          value={formatXofAmount(periodTotals.totalCents)}
          label="Dépenses de la période"
          note={`${periodTotals.count} ligne${periodTotals.count > 1 ? "s" : ""} active${
            periodTotals.count > 1 ? "s" : ""
          }.`}
          tone="warning"
        />
        <LedgerFigure
          value={formatXofAmount(summary.correctionCents)}
          label="Corrections tracées"
          note="Aucune transaction supprimée."
          tone={summary.correctionCents > 0 ? "danger" : "neutral"}
        />
        <LedgerFigure
          value={formatXofAmount(summary.netCents)}
          label="Solde du registre"
          note="Lecture indicative, hors comptabilité."
          tone={summary.netCents >= 0 ? "success" : "danger"}
        />
      </div>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(18rem,0.8fr)]">
        <div className="space-y-10">
          <LedgerSection
            index="01"
            eyebrow="Encaissements"
            title="Par moyen de paiement"
            description="Un paiement électronique non confirmé par le prestataire reste en attente."
          >
            {summary.byMethod.length === 0 ? (
              <p className="text-sm text-ink-soft">Aucun paiement enregistré.</p>
            ) : (
              <div className="divide-y divide-border/70">
                {summary.byMethod.map((method) => (
                  <div
                    key={method.method}
                    className="flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:justify-between"
                  >
                    <p className="font-semibold text-ink">{method.label}</p>
                    <div className="text-right">
                      <p className="font-display text-xl tabular-nums text-ink">
                        {formatXofAmount(method.confirmedCents)}
                      </p>
                      <p className="text-xs text-ink-soft">
                        {method.count} paiement{method.count > 1 ? "s" : ""}
                        {method.pendingCents > 0
                          ? ` · ${formatXofAmount(method.pendingCents)} en attente`
                          : ""}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </LedgerSection>

          <LedgerSection
            index="02"
            eyebrow="Dépenses"
            title={`Répartition du ${formatFinanceDay(from)} au ${formatFinanceDay(to)}`}
            description="Seules les lignes encore actives comptent dans les totaux. Les annulations restent lisibles dans l'historique."
          >
            {categories.length === 0 ? (
              <p className="text-sm text-ink-soft">Aucune dépense active sur cette période.</p>
            ) : (
              <div className="space-y-4">
                {categories.map((category) => {
                  const share =
                    periodTotals.totalCents > 0
                      ? Math.round((category.amountCents / periodTotals.totalCents) * 100)
                      : 0;
                  return (
                    <div key={category.key}>
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="text-sm font-semibold text-ink">{category.label}</p>
                        <p className="text-sm tabular-nums text-ink-soft">
                          {formatXofAmount(category.amountCents)} · {share} %
                        </p>
                      </div>
                      <div
                        className="mt-2 h-2 overflow-hidden rounded-pill bg-inset"
                        role="img"
                        aria-label={`${category.label} : ${share} % des dépenses de la période`}
                      >
                        <div
                          className="h-full rounded-pill bg-terracotta"
                          style={{ width: `${Math.max(share, 2)}%` }}
                        />
                      </div>
                      <p className="mt-1 text-xs text-ink-soft">
                        {category.count} ligne{category.count > 1 ? "s" : ""} active
                        {category.count > 1 ? "s" : ""}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </LedgerSection>

          <LedgerSection
            index="03"
            eyebrow="Lecture"
            title="Ce que le rapport ne dit pas"
            description="Un solde positif ne prouve ni la rentabilité ni l'exactitude du stock."
          >
            <ul className="space-y-3 text-sm text-ink-soft">
              <li>Les achats à crédit non réglés restent des engagements, pas des sorties de caisse.</li>
              <li>Le coût des matières consommées dépend de l&apos;inventaire, pas des seules factures.</li>
              <li>Un écart de caisse se justifie avec un motif, jamais par un ajustement silencieux.</li>
              <li>Les périodes doivent être comparées à activité comparable.</li>
            </ul>
          </LedgerSection>
        </div>

        <aside className="space-y-8">
          <LedgerSection index="04" eyebrow="Contrôles" title="Points à vérifier">
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-ink-soft">En attente</dt>
                <dd className="font-semibold text-ink tabular-nums">
                  {formatXofAmount(summary.pendingCents)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-soft">Dépenses annulées</dt>
                <dd className="font-semibold text-ink tabular-nums">
                  {formatXofAmount(summary.cancelledExpenseCents)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-soft">Écart de caisse</dt>
                <dd className="font-semibold text-ink tabular-nums">
                  {summary.cashDifferenceCents > 0 ? "+" : ""}
                  {formatXofAmount(summary.cashDifferenceCents)}
                </dd>
              </div>
              <div className="flex justify-between gap-3 border-t border-border pt-3">
                <dt className="text-ink-soft">Mouvements de la période</dt>
                <dd className="font-semibold text-ink tabular-nums">{periodMovements.length}</dd>
              </div>
            </dl>
          </LedgerSection>

          <SignalStrip label="Exemple" tone="warning">
            <span className="inline-flex items-start gap-2">
              <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
              Ce rapport agrège des exemples locaux. Il ne doit pas servir de base à
              une déclaration fiscale ou à un partage avec un tiers.
            </span>
          </SignalStrip>

          <StatusBadge tone="lavender">Aucun export automatique</StatusBadge>

          <div className="border-l-4 border-l-forest bg-surface px-4 py-3">
            <p className="eyebrow text-ink-soft">Suite</p>
            <p className="mt-1 text-sm text-ink">
              Le rapport définitif sera calculé dans la version en ligne, avec les mêmes filtres de restaurant et
              d&apos;établissement que le reste de l&apos;application.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
