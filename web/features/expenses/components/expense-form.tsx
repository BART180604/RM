"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { saveExpense } from "../services/local-expenses";
import {
  buildSpentAt,
  createExpense,
  expenseCategories,
  expenseCategoryLabels,
  expenseMethods,
  expenseMethodLabels,
  expenseServiceDate,
} from "../services/expense-rules";
import type {
  ExpenseCategory,
  ExpenseDraftInput,
  ExpenseErrors,
  ExpensePaymentMethod,
} from "../types/expenses.types";
import { recordActivity } from "@/shared/utils/local-activity";
import { ChevronLeftIcon } from "@/shared/components/icons";
import {
  Button,
  LedgerSection,
  SelectField,
  SignalStrip,
  TextAreaField,
  TextField,
} from "@/shared/components/ui";

const initialDraft = (): ExpenseDraftInput => ({
  label: "",
  category: "ACHATS",
  amount: "",
  date: expenseServiceDate(),
  supplier: "",
  method: "especes",
  note: "",
});

export function ExpenseForm() {
  const router = useRouter();
  const [draft, setDraft] = useState<ExpenseDraftInput>(initialDraft);
  const [author, setAuthor] = useState("Propriétaire");
  const [errors, setErrors] = useState<ExpenseErrors>({});
  const [error, setError] = useState("");

  function update<K extends keyof ExpenseDraftInput>(field: K, value: ExpenseDraftInput[K]) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setErrors({});
    try {
      const expense = createExpense({
        input: draft,
        id: `DEP-LOCAL-${Date.now()}`,
        author,
        now: new Date(),
      });
      saveExpense(expense);
      recordActivity({
        actor: author.trim() || "Propriétaire",
        action: "Dépense enregistrée",
        targetType: "DEPENSE",
        targetId: expense.id,
        detail: `${expense.label} · ${formatDraftAmount(expense.amountCents)} · ${formatDraftDate(expense.spentAt)}.`,
      });
      router.push("/finances/depenses");
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "La dépense n'a pas pu être enregistrée.",
      );
    }
  }

  return (
    <div className="space-y-10">
      <header className="border-b-2 border-ink pb-6">
        <Link
          href="/finances/depenses"
          className="page-reveal__item inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-forest"
          style={{ animationDelay: "40ms" }}
        >
          <ChevronLeftIcon className="h-4 w-4" />
          Retour aux dépenses
        </Link>
        <p className="eyebrow mt-4 text-brand page-reveal__item" style={{ animationDelay: "80ms" }}>Finances · FIN-06</p>
        <h1 className="mt-2 max-w-3xl font-display text-4xl leading-[1.05] text-ink sm:text-5xl page-reveal__item" style={{ animationDelay: "140ms" }}>
          Enregistrer une sortie, pas effacer une erreur.
        </h1>
        <p className="mt-4 max-w-2xl text-sm text-ink-soft page-reveal__item" style={{ animationDelay: "200ms" }}>
          Une dépense saisie ici reste sur cet appareil. Son annulation se fera par un motif
          tracé, jamais par suppression de la ligne.
        </p>
      </header>

      {error ? (
        <p
          role="alert"
          className="border-l-4 border-danger bg-danger-surface px-4 py-3 text-sm font-medium text-danger-ink"
        >
          {error}
        </p>
      ) : null}

      <form onSubmit={submit} className="grid gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(18rem,0.8fr)]">
        <div className="space-y-10">
          <LedgerSection index="01" eyebrow="Nature" title="Ce qui a été payé">
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                id="expense-label"
                label="Libellé"
                value={draft.label}
                onChange={(event) => update("label", event.target.value)}
                placeholder="Achat de poisson, sac de riz…"
                error={errors.label}
                autoComplete="off"
                required
              />
              <SelectField
                id="expense-category"
                label="Catégorie"
                value={draft.category}
                onChange={(event) => update("category", event.target.value as ExpenseCategory)}
                options={expenseCategories.map((category) => ({
                  value: category,
                  label: expenseCategoryLabels[category],
                }))}
                error={errors.category}
              />
              <TextField
                id="expense-amount"
                label="Montant en francs CFA"
                type="text"
                inputMode="numeric"
                value={draft.amount}
                onChange={(event) => update("amount", event.target.value)}
                placeholder="42 500"
                hint="Entier, sans décimale. La devise F CFA ne se saisit pas."
                error={errors.amount}
                required
              />
              <TextField
                id="expense-date"
                label="Date de la dépense"
                type="date"
                value={draft.date}
                onChange={(event) => update("date", event.target.value)}
                error={errors.date}
                required
              />
              <TextField
                id="expense-supplier"
                label="Fournisseur ou bénéficiaire"
                value={draft.supplier}
                onChange={(event) => update("supplier", event.target.value)}
                placeholder="Marché, dépôt, employé…"
                error={errors.supplier}
              />
              <SelectField
                id="expense-method"
                label="Moyen de règlement"
                value={draft.method}
                onChange={(event) => update("method", event.target.value as ExpensePaymentMethod)}
                options={expenseMethods.map((method) => ({
                  value: method,
                  label: expenseMethodLabels[method],
                }))}
                error={errors.method}
              />
            </div>
            <div className="mt-5">
              <TextAreaField
                id="expense-note"
                label="Note interne"
                value={draft.note}
                onChange={(event) => update("note", event.target.value)}
                placeholder="Référence du reçu, précision utile à la caisse…"
                hint="Aucune donnée de carte ni secret ne doit être saisi ici."
                error={errors.note}
              />
            </div>
          </LedgerSection>

          <LedgerSection
            index="02"
            eyebrow="Auteur"
            title="Qui engage la dépense"
            description="Le nom saisi est indicatif. Pour une dépense partagée, l'auteur doit être lié à une session sécurisée."
          >
            <TextField
              id="expense-author"
              label="Auteur de la saisie"
              value={author}
              onChange={(event) => setAuthor(event.target.value)}
              required
            />
          </LedgerSection>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-ink pt-5">
            <p className="text-xs text-ink-soft">
              Aucun impact sur la caisse tant que la dépense n&apos;est pas rapprochée.
            </p>
            <Button type="submit">Enregistrer la dépense</Button>
          </div>
        </div>

        <aside className="space-y-8">
          <LedgerSection index="03" eyebrow="Vue" title="Ligne qui sera ajoutée">
            <p className="font-display text-xl text-ink">{draft.label || "Libellé à compléter"}</p>
            <p className="mt-1 text-sm text-ink-soft">
              {draft.category ? expenseCategoryLabels[draft.category] : "Catégorie à choisir"} ·{" "}
              {draft.method ? expenseMethodLabels[draft.method] : "Règlement à choisir"}
            </p>
            <p className="mt-4 font-display text-3xl tabular-nums text-ink">
              {formatDraftAmount(Number(draft.amount.replace(/\s/g, "")) || 0)}
            </p>
            <p className="mt-1 text-xs text-ink-soft">
              {draft.date ? formatDraftDate(buildSpentAt(draft.date)) : "Date à préciser"}
            </p>
            {draft.supplier ? (
              <p className="mt-3 border-t border-border pt-3 text-sm text-ink-soft">
                {draft.supplier}
              </p>
            ) : null}
          </LedgerSection>

          <SignalStrip label="Conservation" tone="warning">
            Une fois enregistrée, la dépense ne sera jamais supprimée. Une erreur s&apos;annule avec
            un motif, et les deux lignes restent visibles.
          </SignalStrip>
        </aside>
      </form>
    </div>
  );
}

function formatDraftAmount(amountCents: number): string {
  return `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(amountCents)} F`;
}

function formatDraftDate(value: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Africa/Porto-Novo",
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(value));
}
