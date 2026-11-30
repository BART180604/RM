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
import { ArrowRightIcon, StockIcon } from "@/shared/components/icons";
import {
  DemoNote,
  LedgerFigure,
  LedgerSection,
  SignalStrip,
  StatusBadge,
} from "@/shared/components/ui";
import { formatDate } from "@/shared/utils/formatDate";

export function InventoryOverview() {
  const local = useLocalInventory();
  const ingredients = [...local.ingredients, ...demoInventory.ingredients].filter((item) => item.active);
  const movements = [...local.movements, ...demoInventory.movements];
  const readings = ingredients.map((ingredient) => readStock(ingredient, movements));
  const alerts = readings.filter((reading) => reading.status !== "OK");
  const recentMovements = [...movements]
    .sort((left, right) => right.at.localeCompare(left.at))
    .slice(0, 5);

  return (
    <div className="space-y-10">
      <header className="grid gap-6 border-b-2 border-ink pb-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <p className="eyebrow text-brand">Stocks · INV-01</p>
          <h1 className="mt-2 max-w-3xl font-display text-4xl leading-[1.05] text-ink sm:text-5xl">
            Ce qui reste, et ce qui reste à vérifier.
          </h1>
          <p className="mt-4 max-w-2xl text-sm text-ink-soft">
            Le stock ci-dessous est calculé à partir des mouvements enregistrés. Il ne remplace pas
            un comptage physique : les écarts se voient, s&apos;expliquent et ne sont jamais effacés.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/stocks/inventaire"
            className="inline-flex min-h-12 items-center justify-center rounded-pill border border-ink px-6 py-3 text-sm font-semibold text-ink transition-colors hover:bg-inset"
          >
            Compter le stock
          </Link>
          <Link
            href="/stocks/mouvements"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-pill bg-terracotta px-6 py-3 text-sm font-semibold text-white shadow-float transition-colors hover:bg-terracotta-strong"
          >
            <StockIcon className="h-5 w-5" />
            Ajouter un mouvement
          </Link>
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <DemoNote />
        <span className="text-xs text-ink-soft">
          Ingrédients, mouvements et coûts affichés ici sont des exemples.
        </span>
      </div>

      {alerts.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {alerts.slice(0, 2).map((reading) => (
            <SignalStrip
              key={reading.ingredient.id}
              label={reading.label}
              tone={stockTone(reading.status)}
            >
              {reading.ingredient.name} · {formatQuantity(reading.theoreticalBaseUnits, reading.ingredient.unit)}{" "}
              restants, seuil à {formatQuantity(reading.ingredient.thresholdBaseUnits, reading.ingredient.unit)}.
            </SignalStrip>
          ))}
        </div>
      ) : null}

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.7fr)_minmax(18rem,0.8fr)]">
        <LedgerSection
          index="01"
          eyebrow="Feuille de stock"
          title="État théorique par ingrédient"
          description="Le seuil est un repère de déclenchement, pas une quantité à commander automatiquement."
        >
          <div className="hidden grid-cols-[minmax(0,1fr)_7rem_7rem_9rem] gap-4 border-b border-ink pb-2 lg:grid">
            <p className="eyebrow text-ink-soft">Ingrédient</p>
            <p className="eyebrow text-right text-ink-soft">Restant</p>
            <p className="eyebrow text-right text-ink-soft">Seuil</p>
            <p className="eyebrow text-right text-ink-soft">Lecture</p>
          </div>
          {readings.map((reading) => (
            <article
              key={reading.ingredient.id}
              className="grid gap-3 border-b border-border/70 py-4 last:border-b-0 lg:grid-cols-[minmax(0,1fr)_7rem_7rem_9rem] lg:items-center lg:gap-4"
            >
              <div className="min-w-0">
                <Link
                  href={`/stocks/ingredients/${reading.ingredient.id}`}
                  className="font-display text-xl text-ink underline-offset-4 hover:underline"
                >
                  {reading.ingredient.name}
                </Link>
                <p className="mt-1 text-xs text-ink-soft">
                  {reading.ingredient.category} · {reading.ingredient.supplier}
                </p>
              </div>
              <p className="font-display text-2xl text-ink tabular-nums lg:text-right">
                {formatQuantity(reading.theoreticalBaseUnits, reading.ingredient.unit)}
              </p>
              <p className="text-sm text-ink-soft tabular-nums lg:text-right">
                {formatQuantity(reading.ingredient.thresholdBaseUnits, reading.ingredient.unit)}
              </p>
              <div className="lg:text-right">
                <StatusBadge tone={stockTone(reading.status)}>{reading.label}</StatusBadge>
              </div>
            </article>
          ))}
        </LedgerSection>

        <aside className="space-y-8">
          <LedgerSection index="02" eyebrow="Derniers gestes" title="Mouvements enregistrés">
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
              <LedgerFigure
                value={String(alerts.length)}
                label="Points d'attention"
                note="Seuils bas, ruptures ou quantité incohérente."
                tone={alerts.length > 0 ? "warning" : "success"}
              />
              <LedgerFigure
                value={String(movements.length)}
                label="Mouvements conservés"
                note="Aucun mouvement n'est supprimé."
              />
            </div>
            <div className="mt-6 space-y-4">
              {recentMovements.map((movement) => {
                const ingredient = ingredients.find((item) => item.id === movement.ingredientId);
                return (
                  <div key={movement.id} className="border-l-2 border-border py-1 pl-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-sm font-semibold text-ink">
                        {movementTypeLabel(movement.type)} · {ingredient?.name ?? movement.ingredientId}
                      </p>
                      <p className="text-xs text-ink-soft">{formatDate(movement.at)}</p>
                    </div>
                    <p className="mt-1 text-xs text-ink-soft">
                      {movement.reason} · {movement.actor}
                    </p>
                  </div>
                );
              })}
            </div>
            <Link
              href="/stocks/mouvements"
              className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-brand underline-offset-4 hover:underline"
            >
              Ouvrir le journal complet
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </LedgerSection>

          <SignalStrip label="Règle de lecture" tone="warning">
            Un stock négatif signale une incohérence, jamais une dette. Vérifiez les entrées, les
            consommations et le dernier comptage avant de corriger.
          </SignalStrip>
        </aside>
      </div>
    </div>
  );
}
