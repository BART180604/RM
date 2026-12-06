"use client";

import { useMemo, useState } from "react";
import { useLocalMenu } from "@/features/catalog/hooks/use-local-menu";
import type { CatalogOptionGroup } from "@/features/catalog/types/catalog.types";
import type { OptionSelection, OrderLine } from "@/features/orders/types/order-draft";
import { CheckIcon, PlusIcon } from "@/shared/components/icons";
import { Button, Card, CardContent, CardHeader, StatusBadge, TextAreaField, TextField } from "@/shared/components/ui";
import { buildOrderLine, calculateLineTotalCents, formatAmount } from "../../orders/services/order-draft";

export function CatalogPicker({ onAdd }: { onAdd: (line: OrderLine) => void }) {
  const { allItems: items } = useLocalMenu();
  const availableCatalog = useMemo(
    () => items.filter((entry) => entry.availability === "DISPONIBLE"),
    [items],
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selections, setSelections] = useState<Record<string, string[]>>({});
  const [quantity, setQuantity] = useState(1);
  const [instruction, setInstruction] = useState("");
  const [error, setError] = useState("");

  const item = availableCatalog.find((entry) => entry.id === selectedId);

  function selectItem(id: string) {
    setSelectedId(id);
    setSelections({});
    setQuantity(1);
    setInstruction("");
    setError("");
  }

  function toggleChoice(group: CatalogOptionGroup, choiceId: string) {
    setError("");
    setSelections((current) => {
      const selected = current[group.id] ?? [];
      const next = selected.includes(choiceId)
        ? selected.filter((id) => id !== choiceId)
        : [...selected, choiceId];
      return { ...current, [group.id]: next };
    });
  }

  function getSelections(): OptionSelection[] {
    if (!item) {
      return [];
    }
    return item.optionGroups.flatMap((group) =>
      (selections[group.id] ?? []).flatMap((choiceId) => {
        const choice = group.choices.find((entry) => entry.id === choiceId);
        if (!choice) {
          return [];
        }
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

  const preview = (() => {
    if (!item) {
      return null;
    }
    try {
      return buildOrderLine({
        id: "preview",
        item,
        quantity,
        selections: getSelections(),
        instruction,
      });
    } catch {
      return null;
    }
  })();

  function addLine() {
    if (!item) {
      return;
    }
    try {
      const line = buildOrderLine({
        id: crypto.randomUUID(),
        item,
        quantity,
        selections: getSelections(),
        instruction,
      });
      onAdd(line);
      selectItem("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Impossible d'ajouter cette ligne.");
    }
  }

  return (
    <Card>
      <CardHeader
        title="Choisir un plat"
        description="Carte : seuls les plats disponibles sont proposés, avec leurs prix et options."
        action={<StatusBadge tone="lavender">MENU-01 · MENU-04</StatusBadge>}
      />
      <CardContent className="space-y-4">
        {availableCatalog.length === 0 ? (
          <p className="border-l-2 border-warning bg-warning-surface/50 px-4 py-3 text-sm text-ink">
            Aucun plat n&apos;est disponible. Rendez un plat disponible depuis la carte avant de
            composer une commande.
          </p>
        ) : null}
        <div className="grid gap-3 sm:grid-cols-2">
          {availableCatalog.map((entry) => {
            const active = entry.id === selectedId;
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => selectItem(entry.id)}
                aria-pressed={active}
                className={`min-h-24 border-b p-4 text-left transition-colors ${
                  active
                    ? "border-brand bg-brand-tint/70"
                    : "border-border/70 bg-transparent hover:bg-brand-tint/35"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-ink">{entry.name}</p>
                    <p className="mt-1 text-xs leading-5 text-ink-soft">{entry.description}</p>
                  </div>
                  <span className="whitespace-nowrap text-sm font-bold text-forest tabular-nums">
                    {formatAmount(entry.unitPriceCents, entry.currency)}
                  </span>
                </div>
                {active ? (
                  <span className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-brand">
                    <CheckIcon className="h-3.5 w-3.5" /> Sélectionné
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {item ? (
          <div className="space-y-4 rounded-xl border border-brand/20 bg-brand-tint/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-display text-lg text-ink">{item.name}</p>
                <p className="text-xs text-ink-soft">Personnalisation conservée sur la ligne de commande.</p>
              </div>
              <StatusBadge tone="sage">
                <CheckIcon className="h-3.5 w-3.5" /> Sélectionné
              </StatusBadge>
            </div>

            {item.optionGroups.map((group) => (
              <fieldset key={group.id} className="space-y-2">
                <legend className="text-sm font-semibold text-ink">
                  {group.label}
                  <span className="ml-2 text-xs font-normal text-ink-soft">
                    {group.required ? "Obligatoire" : "Facultatif"}
                  </span>
                </legend>
                <div className="flex flex-wrap gap-2">
                  {group.choices.map((choice) => {
                    const checked = (selections[group.id] ?? []).includes(choice.id);
                    return (
                      <label
                        key={choice.id}
                        className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-pill border px-3 py-2 text-sm ${
                          checked ? "border-brand bg-brand text-white" : "border-border bg-surface text-ink"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleChoice(group, choice.id)}
                          className="h-4 w-4 accent-current"
                        />
                        <span>{choice.label}</span>
                        {choice.priceDeltaCents > 0 ? (
                          <span className="text-xs opacity-80">
                            +{formatAmount(choice.priceDeltaCents, item.currency)}
                          </span>
                        ) : null}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            ))}

            <div className="grid gap-3 sm:grid-cols-[minmax(0,9rem)_minmax(0,1fr)]">
              <TextField
                id="order-line-quantity"
                label="Quantité"
                type="number"
                min={1}
                step={1}
                value={quantity}
                onChange={(event) => setQuantity(Number(event.target.value))}
              />
              <TextAreaField
                id="order-line-instruction"
                label="Instruction pour la cuisine"
                placeholder="Ex. : sauce à part, sans piment…"
                value={instruction}
                onChange={(event) => setInstruction(event.target.value)}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">Sous-total</p>
                <p className="font-display text-xl text-ink tabular-nums">
                  {preview ? formatAmount(calculateLineTotalCents(preview), item.currency) : "—"}
                </p>
              </div>
              <Button variant="terracotta" size="lg" onClick={addLine} className="min-h-12 min-w-[11rem]">
                <PlusIcon className="h-5 w-5" />
                Ajouter la ligne
              </Button>
            </div>
          </div>
        ) : null}

        {error ? (
          <p className="rounded-2xl bg-danger-surface px-4 py-3 text-sm font-medium text-danger-ink" role="alert">
            {error}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
