"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { useLocalExpenses } from "../hooks/use-local-expenses";
import { demoExpenses } from "../services/demo-expenses";
import { saveExpense } from "../services/local-expenses";
import {
  cancelExpense,
  expenseCategories,
  expenseCategoryLabels,
  expenseMethodLabels,
  expenseServiceDate,
  expenseTotals,
  formatExpenseAmount,
  formatExpenseDay,
} from "../services/expense-rules";
import type { Expense, ExpenseCategory } from "../types/expenses.types";
import { recordActivity } from "@/shared/utils/local-activity";
import { AlertIcon, ArrowRightIcon, FinanceIcon, PlusIcon } from "@/shared/components/icons";
import {
  Button,
  DemoNote,
  EmptyState,
  LedgerFigure,
  LedgerSection,
  SignalStrip,
  StatusBadge,
  TextAreaField,
  TextField,
} from "@/shared/components/ui";

type Filter = "TOUT" | ExpenseCategory;

export function ExpensesOverview() {
  const local = useLocalExpenses();
  const demo = useMemo(() => demoExpenses(), []);
  const [filter, setFilter] = useState<Filter>("TOUT");
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [author, setAuthor] = useState("Propriétaire");
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const expenses = useMemo(
    () =>
      [...local, ...demo]
        .filter((expense) => filter === "TOUT" || expense.category === filter)
        .sort((left, right) => right.spentAt.localeCompare(left.spentAt)),
    [local, demo, filter],
  );
  const allExpenses = useMemo(() => [...local, ...demo], [local, demo]);
  const totals = expenseTotals(allExpenses);
  const cancelled = allExpenses.filter((expense) => expense.status === "ANNULEE").length;
  const topCategory = expenseCategories.reduce(
    (best, category) =>
      totals.byCategory[category] > totals.byCategory[best] ? category : best,
    expenseCategories[0],
  );

  function startCancel(expense: Expense) {
    setCancellingId(expense.id);
    setReason("");
    setError("");
    setFeedback("");
  }

  function submitCancel(event: FormEvent<HTMLFormElement>, expense: Expense) {
    event.preventDefault();
    setError("");
    setFeedback("");
    try {
      const updated = cancelExpense({
        expense,
        reason,
        author,
        now: new Date(),
      });
      saveExpense(updated);
      recordActivity({
        actor: author.trim() || "Propriétaire",
        action: "Dépense annulée",
        targetType: "DEPENSE",
        targetId: expense.id,
        detail: `${expense.label} · ${reason.trim()}`,
      });
      setCancellingId(null);
      setReason("");
      setFeedback("Dépense annulée. La ligne d'origine reste conservée.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "L'annulation n'a pas pu être enregistrée.");
    }
  }

  return (
    <div className="space-y-10">
      <header className="grid gap-6 border-b-2 border-ink pb-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <p className="eyebrow text-brand">Finances · FIN-06</p>
          <h1 className="mt-2 max-w-3xl font-display text-4xl leading-[1.05] text-ink sm:text-5xl">
            Une dépense se trace, elle ne s&apos;efface pas.
          </h1>
          <p className="mt-4 max-w-2xl text-sm text-ink-soft">
            Chaque sortie est datée, catégorisée et rattachée à un règlement. Une erreur
            s&apos;annule avec un motif, sans supprimer la ligne d&apos;origine.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <DemoNote />
            <span className="text-xs text-ink-soft">
              Les montants sont des entiers en F CFA, sans décimale.
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/finances/historique"
            className="inline-flex min-h-12 items-center gap-2 rounded-pill border border-ink px-5 text-sm font-semibold text-ink transition-colors hover:bg-inset"
          >
            Historique financier
          </Link>
          <Link
            href="/finances/depenses/nouvelle"
            className="inline-flex min-h-12 items-center gap-2 rounded-pill bg-terracotta px-5 text-sm font-semibold text-white shadow-float transition-colors hover:bg-terracotta-strong"
          >
            <PlusIcon className="h-5 w-5" />
            Nouvelle dépense
          </Link>
        </div>
      </header>

      <div className="grid gap-8 border-y border-border py-6 sm:grid-cols-2 xl:grid-cols-4">
        <LedgerFigure
          value={formatExpenseAmount({ amountCents: totals.totalCents, currency: "XOF" })}
          label="Dépenses enregistrées"
          note="Hors lignes annulées."
          tone="warning"
        />
        <LedgerFigure value={String(totals.count)} label="Lignes actives" note="Toutes périodes." />
        <LedgerFigure
          value={expenseCategoryLabels[topCategory]}
          label="Premier poste"
          note="Selon les lignes encore actives."
        />
        <LedgerFigure
          value={String(cancelled)}
          label="Lignes annulées"
          note="Conservées avec leur motif."
          tone={cancelled > 0 ? "danger" : "neutral"}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="eyebrow text-ink-soft">Journée de référence</p>
          <p className="mt-1 font-display text-xl text-ink">{formatExpenseDay(expenseServiceDate())}</p>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrer par catégorie">
          <button
            type="button"
            onClick={() => setFilter("TOUT")}
            aria-pressed={filter === "TOUT"}
            className={`min-h-11 rounded-pill px-4 text-sm font-semibold transition-colors ${
              filter === "TOUT"
                ? "bg-forest text-white"
                : "border border-border bg-surface text-ink-soft hover:bg-inset"
            }`}
          >
            Tout
          </button>
          {expenseCategories.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setFilter(category)}
              aria-pressed={filter === category}
              className={`min-h-11 rounded-pill px-4 text-sm font-semibold transition-colors ${
                filter === category
                  ? "bg-forest text-white"
                  : "border border-border bg-surface text-ink-soft hover:bg-inset"
              }`}
            >
              {expenseCategoryLabels[category]}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <div role="alert" className="flex gap-3 border-l-4 border-danger bg-danger-surface px-4 py-3">
          <AlertIcon className="mt-0.5 h-5 w-5 text-danger-ink" />
          <p className="text-sm font-medium text-ink">{error}</p>
        </div>
      ) : null}
      {feedback ? (
        <p role="status" className="rounded-2xl bg-sage-pale px-4 py-3 text-sm font-semibold text-forest-strong">
          {feedback}
        </p>
      ) : null}

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(18rem,0.8fr)]">
        <LedgerSection
          index="01"
          eyebrow="Registre"
          title={`${expenses.length} dépense${expenses.length > 1 ? "s" : ""}`}
          description="Tri par date de dépense, la plus récente d'abord."
        >
          {expenses.length === 0 ? (
            <EmptyState
              icon={<FinanceIcon className="h-8 w-8" />}
              title="Aucune dépense pour ce filtre"
              description="Les achats, salaires et frais peuvent rester vides sans bloquer la caisse."
              action={
                <Link
                  href="/finances/depenses/nouvelle"
                  className="inline-flex min-h-11 items-center rounded-pill bg-forest px-5 text-sm font-semibold text-white"
                >
                  Nouvelle dépense
                </Link>
              }
            />
          ) : (
            <div className="divide-y divide-border/70">
              {expenses.map((expense) => (
                <article key={expense.id} className="py-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-display text-xl text-ink">{expense.label}</p>
                        <StatusBadge tone={expense.origin === "demo" ? "lavender" : "sage"}>
                          {expense.origin === "demo" ? "Exemple" : "Ici"}
                        </StatusBadge>
                        <StatusBadge tone={expense.status === "ANNULEE" ? "danger" : "neutral"}>
                          {expense.status === "ANNULEE" ? "Annulée" : "Enregistrée"}
                        </StatusBadge>
                      </div>
                      <p className="mt-1 text-sm text-ink-soft">
                        {formatExpenseDay(expense.spentAt)} · {expenseCategoryLabels[expense.category]} ·{" "}
                        {expenseMethodLabels[expense.method]}
                        {expense.supplier ? ` · ${expense.supplier}` : ""}
                      </p>
                      {expense.note ? <p className="mt-1 text-xs text-ink-soft">{expense.note}</p> : null}
                      {expense.cancelReason ? (
                        <p className="mt-2 text-xs font-medium text-danger-ink">
                          Motif d&apos;annulation : {expense.cancelReason}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                      <p
                        className={`font-display text-xl tabular-nums ${
                          expense.status === "ANNULEE" ? "text-ink-soft line-through" : "text-ink"
                        }`}
                      >
                        {formatExpenseAmount(expense)}
                      </p>
                      {expense.origin === "local" && expense.status === "ENREGISTREE" ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => startCancel(expense)}
                        >
                          Annuler la dépense
                        </Button>
                      ) : null}
                    </div>
                  </div>

                  {cancellingId === expense.id ? (
                    <form
                      onSubmit={(event) => submitCancel(event, expense)}
                      className="mt-4 space-y-3 rounded-2xl border border-danger/40 bg-danger-surface/40 p-4"
                    >
                      <p className="text-sm font-semibold text-danger-ink">
                        L&apos;annulation conserve la ligne d&apos;origine et son montant.
                      </p>
                      <TextAreaField
                        id={`cancel-reason-${expense.id}`}
                        label="Motif d'annulation"
                        value={reason}
                        onChange={(event) => setReason(event.target.value)}
                        placeholder="Erreur de saisie, doublon, dépense non engagée…"
                        required
                      />
                      <TextField
                        id={`cancel-author-${expense.id}`}
                        label="Auteur"
                        value={author}
                        onChange={(event) => setAuthor(event.target.value)}
                        required
                      />
                      <div className="flex flex-wrap gap-2">
                        <Button type="submit" variant="terracotta" size="sm">
                          Confirmer l&apos;annulation
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => setCancellingId(null)}
                        >
                          Renoncer
                        </Button>
                      </div>
                    </form>
                  ) : null}
                </article>
              ))}
            </div>
          )}
        </LedgerSection>

        <aside className="space-y-8">
          <LedgerSection index="02" eyebrow="Répartition" title="Par catégorie">
            <dl className="space-y-2">
              {expenseCategories
                .filter((category) => totals.byCategory[category] > 0)
                .map((category) => (
                  <div key={category} className="flex justify-between gap-3 border-b border-border/60 pb-2 text-sm">
                    <dt className="text-ink-soft">{expenseCategoryLabels[category]}</dt>
                    <dd className="font-semibold text-ink tabular-nums">
                      {formatExpenseAmount({ amountCents: totals.byCategory[category], currency: "XOF" })}
                    </dd>
                  </div>
                ))}
              {totals.count === 0 ? (
                <p className="text-sm text-ink-soft">Aucune dépense active enregistrée.</p>
              ) : null}
            </dl>
          </LedgerSection>

          <SignalStrip label="Pas de suppression" tone="warning">
            Une annulation change le statut et ajoute un motif. La ligne, son montant et son auteur
            restent consultables dans l&apos;historique.
          </SignalStrip>

          <Link
            href="/finances/historique"
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-pill border border-border bg-surface px-4 text-sm font-semibold text-forest hover:bg-sage-pale"
          >
            Voir tous les mouvements financiers
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </aside>
      </div>
    </div>
  );
}
