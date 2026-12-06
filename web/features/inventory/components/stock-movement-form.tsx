"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useLocalInventory } from "@/features/inventory/hooks/use-local-inventory";
import { demoInventory } from "@/features/inventory/services/demo-inventory";
import {
  formatQuantity,
  recordMovement,
  theoreticalStock,
} from "@/features/inventory/services/inventory-rules";
import { appendMovement } from "@/features/inventory/services/local-inventory";
import type { MovementType } from "@/features/inventory/types/inventory.types";
import { AlertIcon, ArrowRightIcon } from "@/shared/components/icons";
import {
  LedgerField,
  LedgerSection,
  SelectField,
  SignalStrip,
  TextAreaField,
  TextField,
} from "@/shared/components/ui";

let fallbackCounter = 0;

function localId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  fallbackCounter += 1;
  return `${prefix}-${Date.now()}-${fallbackCounter}`;
}

const typeOptions = [
  { value: "ENTREE", label: "Entrée de stock" },
  { value: "CONSOMMATION", label: "Consommation" },
  { value: "PERTE", label: "Perte constatée" },
  { value: "AJUSTEMENT", label: "Ajustement justifié" },
];

export function StockMovementForm() {
  const local = useLocalInventory();
  const ingredients = [...local.ingredients, ...demoInventory.ingredients].filter((item) => item.active);
  const movements = [...local.movements, ...demoInventory.movements];
  const [ingredientId, setIngredientId] = useState(ingredients[0]?.id ?? "");
  const [type, setType] = useState<MovementType>("ENTREE");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");
  const [actor, setActor] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const ingredient = ingredients.find((item) => item.id === ingredientId);
  const parsedQuantity = Number(quantity);
  const quantityIsValid = quantity.trim().length > 0 && Number.isInteger(parsedQuantity);
  const signedDelta =
    type === "CONSOMMATION" || type === "PERTE"
      ? -Math.abs(parsedQuantity || 0)
      : parsedQuantity || 0;
  const currentStock = ingredient ? theoreticalStock(ingredient.id, movements) : 0;
  const previewStock = currentStock + (quantityIsValid ? signedDelta : 0);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    try {
      if (!ingredient) {
        throw new Error("Ajoutez d'abord un ingrédient actif.");
      }
      const movement = recordMovement({
        id: localId("MOV-LOCAL"),
        ingredientId: ingredient.id,
        type,
        deltaBaseUnits: parsedQuantity,
        reason,
        actor,
        at: new Date().toISOString(),
      });
      appendMovement(movement);
      setSuccess(`${movement.reason} enregistré. Le mouvement reste visible dans le journal.`);
      setQuantity("");
      setReason("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Le mouvement n'a pas pu être enregistré.");
    }
  }

  return (
    <div className="space-y-10">
      <header className="grid gap-6 border-b-2 border-ink pb-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <p className="eyebrow text-brand page-reveal__item" style={{ animationDelay: "60ms" }}>Journal de stock · INV-07</p>
          <h1 className="mt-2 font-display text-4xl leading-tight text-ink sm:text-5xl page-reveal__item" style={{ animationDelay: "130ms" }}>
            Un mouvement sans trace n&apos;est pas un stock fiable.
          </h1>
          <p className="mt-4 max-w-2xl text-sm text-ink-soft page-reveal__item" style={{ animationDelay: "200ms" }}>
            Entrez le geste tel qu&apos;il s&apos;est passé. Le registre garde le motif, l&apos;auteur
            et l&apos;horodatage ; il ne supprime jamais une ligne déjà écrite.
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
            <p className="font-semibold text-danger-ink">Mouvement refusé.</p>
            <p className="mt-1 text-sm text-ink">{error}</p>
          </div>
        </div>
      ) : null}

      {success ? <SignalStrip label="Mouvement enregistré" tone="success">{success}</SignalStrip> : null}

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(18rem,0.8fr)]">
        <form onSubmit={handleSubmit} className="space-y-10">
          <LedgerSection
            index="01"
            eyebrow="Saisie"
            title="Décrire le mouvement"
            description="Les sorties se saisissent en quantité positive ; le registre les enregistre en négatif."
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <SelectField
                id="movement-ingredient"
                label="Ingrédient"
                value={ingredientId}
                onChange={(event) => setIngredientId(event.target.value)}
                options={ingredients.map((item) => ({ value: item.id, label: item.name }))}
                required
              />
              <SelectField
                id="movement-type"
                label="Type de mouvement"
                value={type}
                onChange={(event) => setType(event.target.value as MovementType)}
                options={typeOptions}
                required
              />
              <TextField
                id="movement-quantity"
                label={`Quantité en ${ingredient?.unit ?? "unité de base"}`}
                type="number"
                inputMode="numeric"
                step={1}
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
                hint="Un entier. Les décimales ne sont pas acceptées."
                required
              />
              <TextField
                id="movement-actor"
                label="Auteur du mouvement"
                value={actor}
                onChange={(event) => setActor(event.target.value)}
                placeholder="Qui a constaté le geste ?"
                required
              />
            </div>
            <div className="mt-5">
              <TextAreaField
                id="movement-reason"
                label="Motif"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Ex. : réception fournisseur, service du midi, chaîne du froid interrompue…"
                required
              />
            </div>
          </LedgerSection>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-ink pt-5">
            <p className="text-xs text-ink-soft">
              Ce mouvement reste sur cet appareil et ne modifie pas un stock synchronisé.
            </p>
            <button
              type="submit"
              className="inline-flex min-h-12 items-center justify-center rounded-pill bg-terracotta px-6 py-3 text-sm font-semibold text-white shadow-float transition-colors hover:bg-terracotta-strong"
            >
              Écrire dans le journal
            </button>
          </div>
        </form>

        <aside className="space-y-8">
          <LedgerSection index="02" eyebrow="Projection" title="Après ce mouvement">
            {ingredient ? (
              <>
                <dl className="sm:hidden">
                  <LedgerField label="Stock actuel" value={formatQuantity(currentStock, ingredient.unit)} />
                  <LedgerField label="Variation" value={formatQuantity(signedDelta, ingredient.unit)} />
                  <LedgerField label="Stock projeté" value={formatQuantity(previewStock, ingredient.unit)} />
                </dl>
                <div className="hidden sm:block">
                  <p className="font-display text-5xl leading-none text-ink tabular-nums">
                    {formatQuantity(previewStock, ingredient.unit)}
                  </p>
                  <p className="eyebrow mt-3 text-ink-soft">Stock projeté</p>
                  <p className="mt-3 text-sm text-ink-soft">
                    Actuellement {formatQuantity(currentStock, ingredient.unit)} · variation{" "}
                    {formatQuantity(signedDelta, ingredient.unit)}
                  </p>
                </div>
              </>
            ) : (
              <p className="text-sm text-ink-soft">Aucun ingrédient actif disponible.</p>
            )}
          </LedgerSection>

          <SignalStrip label="Motif obligatoire" tone="warning">
            Une perte ou un ajustement sans motif n&apos;a aucune valeur pour le restaurateur.
            Écrivez ce qui s&apos;est passé, pas seulement un chiffre.
          </SignalStrip>
        </aside>
      </div>
    </div>
  );
}
