"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useLocalInventory } from "@/features/inventory/hooks/use-local-inventory";
import { demoInventory } from "@/features/inventory/services/demo-inventory";
import {
  computeVariance,
  createInventoryCount,
  formatQuantity,
  theoreticalStock,
} from "@/features/inventory/services/inventory-rules";
import { appendCount } from "@/features/inventory/services/local-inventory";
import { AlertIcon, ArrowRightIcon } from "@/shared/components/icons";
import {
  LedgerField,
  LedgerSection,
  SignalStrip,
  TextField,
} from "@/shared/components/ui";
import { formatDate } from "@/shared/utils/formatDate";
import { formatXofAmount } from "@/shared/utils/formatPrice";

let fallbackCounter = 0;

function localId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  fallbackCounter += 1;
  return `${prefix}-${Date.now()}-${fallbackCounter}`;
}

export function InventoryCountForm() {
  const local = useLocalInventory();
  const ingredients = [...local.ingredients, ...demoInventory.ingredients].filter((item) => item.active);
  const movements = [...local.movements, ...demoInventory.movements];
  const [actor, setActor] = useState("");
  const [counts, setCounts] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const lines = ingredients.flatMap((ingredient) => {
    const raw = counts[ingredient.id] ?? "";
    if (raw.trim().length === 0) {
      return [];
    }
    return [
      {
        ingredientId: ingredient.id,
        countedBaseUnits: Number(raw),
        note: notes[ingredient.id] ?? "",
      },
    ];
  });

  let preview: ReturnType<typeof computeVariance> = [];
  let previewError = "";
  try {
    preview = computeVariance(lines, ingredients, movements);
  } catch (cause) {
    previewError = cause instanceof Error ? cause.message : "Comptage invalide.";
  }

  const lastCount = [...local.counts, ...demoInventory.counts].sort((left, right) =>
    right.countedAt.localeCompare(left.countedAt),
  )[0];

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    try {
      const count = createInventoryCount({
        id: localId("INV-LOCAL"),
        countedAt: new Date().toISOString(),
        actor,
        lines,
        ingredients,
        movements,
      });
      appendCount(count);
      setSuccess("Comptage enregistré. Le stock théorique n'a pas été modifié automatiquement.");
      setCounts({});
      setNotes({});
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Le comptage n'a pas pu être enregistré.");
    }
  }

  return (
    <div className="space-y-10">
      <header className="grid gap-6 border-b-2 border-ink pb-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <p className="eyebrow text-brand page-reveal__item" style={{ animationDelay: "60ms" }}>Comptage physique · INV-06</p>
          <h1 className="mt-2 font-display text-4xl leading-tight text-ink sm:text-5xl page-reveal__item" style={{ animationDelay: "130ms" }}>
            Comptez ce qui est là, pas ce que vous aimeriez voir.
          </h1>
          <p className="mt-4 max-w-2xl text-sm text-ink-soft page-reveal__item" style={{ animationDelay: "200ms" }}>
            L&apos;écart entre le registre et le plateau est une information. Il s&apos;explique,
            il reste tracé, et il ne déclenche aucune régularisation automatique.
          </p>
        </div>
        <Link
          href="/stocks"
          className="page-reveal__item inline-flex min-h-11 items-center gap-2 border-b border-ink text-sm font-semibold text-ink transition-colors hover:text-brand"
          style={{ animationDelay: "260ms" }}
        >
          Retour à la feuille de stock
          <ArrowRightIcon className="h-4 w-4" />
        </Link>
      </header>

      {error ? (
        <div role="alert" className="flex gap-3 border-l-4 border-danger bg-danger-surface px-4 py-3">
          <AlertIcon className="mt-0.5 h-5 w-5 text-danger-ink" />
          <div>
            <p className="font-semibold text-danger-ink">Comptage refusé.</p>
            <p className="mt-1 text-sm text-ink">{error}</p>
          </div>
        </div>
      ) : null}

      {success ? <SignalStrip label="Comptage conservé" tone="success">{success}</SignalStrip> : null}

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.7fr)_minmax(18rem,0.8fr)]">
        <form onSubmit={handleSubmit} className="space-y-10">
          <LedgerSection
            index="01"
            eyebrow="Comptage"
            title="Relever la quantité constatée"
            description="Laissez vide un ingrédient non compté. Ajoutez un motif dès qu'un écart apparaît."
          >
            <div className="max-w-sm">
              <TextField
                id="count-actor"
                label="Personne qui compte"
                value={actor}
                onChange={(event) => setActor(event.target.value)}
                placeholder="Nom de l'agent"
                required
              />
            </div>

            <div className="mt-8 hidden grid-cols-[minmax(0,1fr)_7rem_7rem_minmax(0,1fr)] gap-4 border-b border-ink pb-2 lg:grid">
              <p className="eyebrow text-ink-soft">Ingrédient</p>
              <p className="eyebrow text-right text-ink-soft">Théorique</p>
              <p className="eyebrow text-right text-ink-soft">Compté</p>
              <p className="eyebrow text-ink-soft">Motif si écart</p>
            </div>
            {ingredients.map((ingredient) => {
              const theoreticalBaseUnits = theoreticalStock(ingredient.id, movements);
              const raw = counts[ingredient.id] ?? "";
              const counted = raw.trim().length > 0 ? Number(raw) : null;
              const difference = counted === null ? null : counted - theoreticalBaseUnits;
              return (
                <div
                  key={ingredient.id}
                  className="grid gap-3 border-b border-border/70 py-4 last:border-b-0 lg:grid-cols-[minmax(0,1fr)_7rem_7rem_minmax(0,1fr)] lg:items-center lg:gap-4"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-ink">{ingredient.name}</p>
                    <p className="mt-1 text-xs text-ink-soft">{ingredient.category}</p>
                  </div>
                  <p className="text-sm text-ink-soft tabular-nums lg:text-right">
                    <span className="lg:hidden">Théorique : </span>
                    {formatQuantity(theoreticalBaseUnits, ingredient.unit)}
                  </p>
                  <div>
                    <label className="sr-only" htmlFor={`count-${ingredient.id}`}>
                      Quantité comptée pour {ingredient.name}
                    </label>
                    <input
                      id={`count-${ingredient.id}`}
                      type="number"
                      inputMode="numeric"
                      step={1}
                      min={0}
                      value={raw}
                      onChange={(event) =>
                        setCounts((current) => ({ ...current, [ingredient.id]: event.target.value }))
                      }
                      placeholder="0"
                      className="min-h-12 w-full rounded-2xl border border-border bg-surface px-3 py-2 text-sm text-ink tabular-nums focus:border-brand"
                    />
                  </div>
                  <div>
                    <label className="sr-only" htmlFor={`count-note-${ingredient.id}`}>
                      Motif de l&apos;écart pour {ingredient.name}
                    </label>
                    <input
                      id={`count-note-${ingredient.id}`}
                      type="text"
                      value={notes[ingredient.id] ?? ""}
                      onChange={(event) =>
                        setNotes((current) => ({ ...current, [ingredient.id]: event.target.value }))
                      }
                      placeholder={difference !== null && difference !== 0 ? "Écart à expliquer" : "Facultatif"}
                      className="min-h-12 w-full rounded-2xl border border-border bg-surface px-3 py-2 text-sm text-ink focus:border-brand"
                    />
                    {difference !== null && difference !== 0 ? (
                      <p className="eyebrow mt-1 text-warning-ink">
                        Écart : {formatQuantity(difference, ingredient.unit)}
                      </p>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </LedgerSection>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-ink pt-5">
            <p className="text-xs text-ink-soft">
              Le comptage est conservé comme observation. Aucune écriture de stock n&apos;est créée ici.
            </p>
            <button
              type="submit"
              className="inline-flex min-h-12 items-center justify-center rounded-pill bg-terracotta px-6 py-3 text-sm font-semibold text-white shadow-float transition-colors hover:bg-terracotta-strong"
            >
              Enregistrer le comptage
            </button>
          </div>
        </form>

        <aside className="space-y-8">
          <LedgerSection index="02" eyebrow="Écarts" title="Lecture du comptage">
            {previewError ? (
              <SignalStrip label="Saisie à corriger" tone="warning">{previewError}</SignalStrip>
            ) : preview.length === 0 ? (
              <p className="text-sm text-ink-soft">
                Saisissez au moins une quantité comptée pour voir apparaître les écarts.
              </p>
            ) : (
              <div className="space-y-4">
                {preview.map((line) => (
                  <div key={line.ingredient.id} className="border-l-2 border-border pl-4">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="text-sm font-semibold text-ink">{line.ingredient.name}</p>
                      <p className="font-display text-xl text-ink tabular-nums">
                        {formatQuantity(line.differenceBaseUnits, line.ingredient.unit)}
                      </p>
                    </div>
                    <p className="mt-1 text-xs text-ink-soft">
                      {line.explained
                        ? "Écart expliqué ou nul."
                        : `Motif manquant · ${formatXofAmount(line.estimatedValueCents, "XOF")} estimés.`}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </LedgerSection>

          {lastCount ? (
            <LedgerSection index="03" eyebrow="Historique" title="Dernier comptage conservé">
              <dl>
                <LedgerField label="Date" value={formatDate(lastCount.countedAt)} />
                <LedgerField label="Auteur" value={lastCount.actor} />
                <LedgerField label="Lignes comptées" value={String(lastCount.lines.length)} />
              </dl>
            </LedgerSection>
          ) : null}

          <SignalStrip label="Décision humaine" tone="warning">
            Un écart peut venir d&apos;une recette, d&apos;une perte, d&apos;un don ou d&apos;une erreur de
            saisie. C&apos;est à l&apos;exploitant de décider la suite.
          </SignalStrip>
        </aside>
      </div>
    </div>
  );
}
