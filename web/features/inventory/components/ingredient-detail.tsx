"use client";

import Link from "next/link";
import { useLocalInventory } from "@/features/inventory/hooks/use-local-inventory";
import { demoInventory } from "@/features/inventory/services/demo-inventory";
import {
  formatQuantity,
  movementTypeLabel,
  readStock,
  stockTone,
} from "@/features/inventory/services/inventory-rules";
import { ArrowRightIcon } from "@/shared/components/icons";
import {
  DemoNote,
  EmptyState,
  LedgerField,
  LedgerFigure,
  LedgerSection,
  SignalStrip,
  StatusBadge,
  EditorialHeader,
} from "@/shared/components/ui";
import { formatDate } from "@/shared/utils/formatDate";
import { formatXofAmount } from "@/shared/utils/formatPrice";

export function IngredientDetail({ ingredientId }: { ingredientId: string }) {
  const local = useLocalInventory();
  const ingredients = [...local.ingredients, ...demoInventory.ingredients];
  const movements = [...local.movements, ...demoInventory.movements];
  const ingredient = ingredients.find((item) => item.id === ingredientId);

  if (!ingredient) {
    return (
      <EmptyState
        title="Ingrédient introuvable"
        description="Cet ingrédient n'est pas disponible sur cet appareil."
        action={
          <Link
            href="/stocks"
            className="inline-flex min-h-11 items-center rounded-pill bg-terracotta px-5 text-sm font-semibold text-white"
          >
            Retour au stock
          </Link>
        }
      />
    );
  }

  const reading = readStock(ingredient, movements);
  const ingredientMovements = movements
    .filter((movement) => movement.ingredientId === ingredient.id)
    .sort((left, right) => right.at.localeCompare(left.at));

  return (
    <div className="space-y-10">
      <EditorialHeader
        kicker="Fiche ingrédient"
        title={ingredient.name}
        description={`${formatQuantity(reading.theoreticalBaseUnits, ingredient.unit)} en stock théorique. Le stock théorique n'est pas une mesure physique certaine.`}
        meta={
          <>
            <span className="text-sm text-ink-soft">{ingredient.category}</span>
            <StatusBadge tone={stockTone(reading.status)}>{reading.label}</StatusBadge>
            {ingredient.origin === "demo" ? <DemoNote /> : null}
          </>
        }
        action={
          <Link href="/stocks/mouvements" className="editorial-header__cta">
            Enregistrer un mouvement
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        }
      />

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(18rem,0.8fr)]">
        <div className="space-y-10">
          <LedgerSection
            eyebrow="Stock"
            title="Lecture du jour"
            description="Le chiffre affiché résulte de la somme des mouvements conservés, sans écrasement."
          >
            <div className="grid gap-6 sm:grid-cols-2">
              <LedgerFigure
                value={formatQuantity(reading.theoreticalBaseUnits, ingredient.unit)}
                label="Stock théorique"
                note="Calculé, pas compté physiquement."
                tone={stockTone(reading.status)}
              />
              <LedgerFigure
                value={formatQuantity(ingredient.thresholdBaseUnits, ingredient.unit)}
                label="Seuil bas"
                note="Repère de vigilance, pas une commande automatique."
              />
            </div>
          </LedgerSection>

          <LedgerSection
            eyebrow="Journal"
            title="Mouvements conservés"
            description="Chaque ligne garde son motif, son auteur et sa date. Aucune ligne n'est supprimée."
          >
            {ingredientMovements.length === 0 ? (
              <p className="border-l-2 border-border py-4 pl-4 text-sm text-ink-soft">
                Aucun mouvement enregistré pour cet ingrédient.
              </p>
            ) : (
              <div>
                {ingredientMovements.map((movement) => (
                  <article
                    key={movement.id}
                    className="grid gap-2 border-b border-border/70 py-4 last:border-b-0 sm:grid-cols-[8rem_minmax(0,1fr)_auto] sm:items-center"
                  >
                    <p className="eyebrow text-brand">{movementTypeLabel(movement.type)}</p>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">{movement.reason}</p>
                      <p className="mt-1 text-xs text-ink-soft">
                        {movement.actor} · {formatDate(movement.at)}
                      </p>
                    </div>
                    <p
                      className={`font-display text-xl tabular-nums sm:text-right ${
                        movement.deltaBaseUnits < 0 ? "text-terracotta" : "text-forest-text"
                      }`}
                    >
                      {movement.deltaBaseUnits > 0 ? "+" : ""}
                      {formatQuantity(movement.deltaBaseUnits, ingredient.unit)}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </LedgerSection>
        </div>

        <aside className="space-y-8">
          <LedgerSection eyebrow="Fiche technique" title="Repères d'achat">
            <dl>
              <LedgerField label="Unité de base" value={ingredient.unit} />
              <LedgerField
                label="Coût unitaire estimé"
                value={formatXofAmount(ingredient.costPerUnitCents, "XOF")}
                detail="Coût indicatif, pas un prix d'achat confirmé."
              />
              <LedgerField label="Fournisseur" value={ingredient.supplier || "Non renseigné"} />
              <LedgerField label="État" value={ingredient.active ? "Actif" : "Désactivé"} />
            </dl>
          </LedgerSection>

          <SignalStrip label="À ne pas confondre" tone="warning">
            Un écart entre stock théorique et comptage physique n&apos;est pas une perte prouvée. Il
            doit être expliqué avant toute régularisation.
          </SignalStrip>
        </aside>
      </div>
    </div>
  );
}
