"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { CatalogItem, CatalogOptionGroup } from "../types/catalog.types";
import type { OptionSelection } from "@/features/orders/types/order-draft";
import {
  buildOrderLine,
  formatAmount,
} from "@/features/orders/services/order-draft";
import { stagePendingOrderLine } from "@/features/orders/services/pending-order-line";
import { ArrowRightIcon, CheckIcon, PlusIcon } from "@/shared/components/icons";

export function DishOrderPanel({ item }: { item: CatalogItem }) {
  const router = useRouter();
  const [selections, setSelections] = useState<Record<string, string[]>>({});
  const [quantity, setQuantity] = useState(1);
  const [instruction, setInstruction] = useState("");
  const [error, setError] = useState("");
  const [added, setAdded] = useState(false);
  const unavailable = item.availability === "INDISPONIBLE";

  function getSelections(): OptionSelection[] {
    return item.optionGroups.flatMap((group) =>
      (selections[group.id] ?? []).flatMap((choiceId) => {
        const choice = group.choices.find((entry) => entry.id === choiceId);
        if (!choice) return [];
        return [
          {
            groupId: group.id,
            groupLabel: group.label,
            choiceId: choice.id,
            choiceLabel: choice.label,
            priceDeltaCents: choice.priceDeltaCents,
          },
        ];
      }),
    );
  }

  const selectedDeltaCents = getSelections().reduce(
    (total, selection) => total + selection.priceDeltaCents,
    0,
  );
  const subtotalCents = (item.unitPriceCents + selectedDeltaCents) * quantity;

  function toggleChoice(group: CatalogOptionGroup, choiceId: string) {
    setError("");
    const selected = selections[group.id] ?? [];
    if (selected.includes(choiceId)) {
      setSelections((current) => ({
        ...current,
        [group.id]: selected.filter((id) => id !== choiceId),
      }));
      return;
    }
    if (selected.length >= group.maxSelections) {
      if (group.maxSelections === 1) {
        setSelections((current) => ({ ...current, [group.id]: [choiceId] }));
        return;
      }
      setError(`${group.label} : ${group.maxSelections} choix maximum.`);
      return;
    }
    setSelections((current) => ({ ...current, [group.id]: [...selected, choiceId] }));
  }

  function addToOrder() {
    if (unavailable) return;
    setError("");
    try {
      const line = buildOrderLine({
        id: crypto.randomUUID(),
        item,
        quantity,
        selections: getSelections(),
        instruction,
      });
      stagePendingOrderLine(line);
      setAdded(true);
      window.setTimeout(() => router.push("/commandes/nouvelle"), 360);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Impossible d'ajouter ce plat.");
    }
  }

  return (
    <section aria-labelledby="dish-order-title" className="mt-8 border-t border-border/70 pt-7">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="dish-order-title" className="font-display text-3xl leading-none text-ink">
          Composer votre plat
        </h2>
        <p className="text-xs text-ink-soft">
          Prix entier en F CFA · options vérifiées avant l&apos;ajout
        </p>
      </div>

      {unavailable ? (
        <p className="mt-4 border-l-2 border-danger bg-danger-surface/60 px-4 py-3 text-sm text-danger-ink">
          Ce plat est indisponible{item.availabilityReason ? ` : ${item.availabilityReason}` : "."} La
          commande est désactivée, mais la fiche reste consultable.
        </p>
      ) : null}

      {item.optionGroups.length === 0 ? (
        <p className="mt-4 text-sm text-ink-soft">
          Aucune personnalisation : ce plat s&apos;ajoute tel quel.
        </p>
      ) : (
        <div className="mt-5 space-y-6">
          {item.optionGroups.map((group) => {
            const selected = selections[group.id] ?? [];
            return (
              <fieldset key={group.id} disabled={unavailable} className="min-w-0">
                <legend className="flex w-full flex-wrap items-baseline justify-between gap-2 border-b border-border/70 pb-2">
                  <span className="font-display text-xl text-ink">{group.label}</span>
                  <span className="text-xs text-ink-soft">
                    {group.required ? "Obligatoire" : "Facultatif"} · {group.minSelections} à{" "}
                    {group.maxSelections} choix
                  </span>
                </legend>
                <ul className="divide-y divide-border/50">
                  {group.choices.map((choice) => {
                    const checked = selected.includes(choice.id);
                    return (
                      <li key={choice.id}>
                        <label
                          className={`flex min-h-12 cursor-pointer items-center justify-between gap-4 py-3 text-sm transition-colors ${
                            checked ? "text-ink" : "text-ink-soft hover:text-ink"
                          } ${unavailable ? "cursor-not-allowed opacity-60" : ""}`}
                        >
                          <span className="flex min-w-0 items-center gap-3">
                            <input
                              type={group.maxSelections === 1 ? "radio" : "checkbox"}
                              name={group.maxSelections === 1 ? `dish-group-${group.id}` : undefined}
                              checked={checked}
                              onChange={() => toggleChoice(group, choice.id)}
                              disabled={unavailable}
                              className="h-4 w-4 shrink-0 accent-[var(--brand-accent)]"
                            />
                            <span className="min-w-0">{choice.label}</span>
                          </span>
                          <span className="shrink-0 text-xs font-semibold tabular-nums text-forest-text">
                            {choice.priceDeltaCents > 0
                              ? `+${formatAmount(choice.priceDeltaCents, item.currency)}`
                              : "Inclus"}
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </fieldset>
            );
          })}
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-end">
        <div>
          <p className="eyebrow text-ink-soft" id="dish-quantity-label">
            Quantité
          </p>
          <div
            role="group"
            aria-labelledby="dish-quantity-label"
            className="mt-2 inline-flex min-h-12 items-center rounded-pill border border-border bg-surface"
          >
            <button
              type="button"
              onClick={() => setQuantity((current) => Math.max(1, current - 1))}
              disabled={unavailable || quantity <= 1}
              aria-label="Diminuer la quantité"
              className="flex h-12 w-11 items-center justify-center rounded-l-pill text-lg text-forest-text transition-colors hover:bg-surface-muted disabled:opacity-40"
            >
              −
            </button>
            <output aria-live="polite" className="min-w-8 text-center font-display text-xl tabular-nums text-ink">
              {quantity}
            </output>
            <button
              type="button"
              onClick={() => setQuantity((current) => Math.min(99, current + 1))}
              disabled={unavailable || quantity >= 99}
              aria-label="Augmenter la quantité"
              className="flex h-12 w-11 items-center justify-center rounded-r-pill text-lg text-forest-text transition-colors hover:bg-surface-muted disabled:opacity-40"
            >
              +
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="dish-instruction" className="eyebrow block text-ink-soft">
            Instruction pour la cuisine (facultatif)
          </label>
          <textarea
            id="dish-instruction"
            value={instruction}
            onChange={(event) => setInstruction(event.target.value)}
            rows={2}
            placeholder="Ex. : sans piment, sauce à part…"
            disabled={unavailable}
            className="mt-2 w-full rounded-2xl border border-border bg-surface px-4 py-3 text-sm text-ink placeholder:text-ink-soft focus:border-brand"
          />
        </div>
      </div>

      {error ? (
        <p role="alert" className="mt-4 border-l-2 border-danger bg-danger-surface/60 px-4 py-3 text-sm font-medium text-danger-ink">
          {error}
        </p>
      ) : null}

      <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-t border-border/70 pt-5">
        <div>
          <p className="eyebrow text-ink-soft">Sous-total</p>
          <p className="mt-1 font-display text-4xl leading-none tabular-nums text-forest-text">
            {formatAmount(subtotalCents, item.currency)}
          </p>
          <p className="mt-1 text-xs text-ink-soft">
            {quantity} × {formatAmount(item.unitPriceCents + selectedDeltaCents, item.currency)}
          </p>
        </div>
        <button
          type="button"
          onClick={addToOrder}
          disabled={unavailable || added}
          className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-pill px-6 text-sm font-semibold text-white shadow-float transition-[transform,background-color] duration-200 ease-editorial active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-55 ${
            added ? "bg-success" : "bg-terracotta hover:bg-terracotta-strong"
          }`}
        >
          {added ? <CheckIcon className="h-4 w-4" /> : <PlusIcon className="h-4 w-4" />}
          {added ? "Ajouté à la commande" : "Ajouter à la commande"}
          {added ? null : <ArrowRightIcon className="h-4 w-4" />}
        </button>
      </div>
    </section>
  );
}
