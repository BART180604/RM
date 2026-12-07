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
  LedgerSection,
  SignalStrip,
  StatusBadge,
  WorkspaceHero,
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
  const stockSummary = [
    { value: ingredients.length, label: "Ingrédients suivis" },
    { value: alerts.length, label: "À surveiller", attention: alerts.length > 0 },
    { value: movements.length, label: "Mouvements" },
  ];

  return (
    <div className="space-y-6 lg:space-y-8">
      <WorkspaceHero
        compact
        eyebrow="Stocks · la mise en place"
        title="Les ingrédients du prochain service."
        description="Repères calculés depuis les mouvements saisis. Le comptage physique reste la mesure certaine ; chaque écart se note et s’explique."
        image="/images/menu-poisson-demo.jpg"
        primaryHref="/stocks/mouvements"
        primaryLabel="Enregistrer un mouvement"
        secondaryHref="/stocks/inventaire"
        secondaryLabel="Faire un comptage"
      />

      <div className="flex flex-wrap items-center gap-3">
        <DemoNote />
        <span className="text-xs text-ink-soft">
          Ingrédients, mouvements et coûts affichés ici sont des exemples.
        </span>
      </div>

      <section
        aria-label="Résumé des stocks"
        className="grid grid-cols-3 divide-x divide-border/70 border-y border-border/70 bg-surface/40"
      >
        {stockSummary.map((metric) => (
          <div key={metric.label} className="min-w-0 px-3 py-3 sm:px-5 sm:py-4">
            <p
              className={`font-display text-3xl leading-none tabular-nums sm:text-4xl ${
                metric.attention ? "text-brand" : "text-ink"
              }`}
            >
              {metric.value}
            </p>
            <p className="mt-2 text-[0.62rem] font-semibold uppercase leading-4 tracking-[0.12em] text-ink-soft sm:text-xs">
              {metric.label}
            </p>
          </div>
        ))}
      </section>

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

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.7fr)_minmax(18rem,0.8fr)]">
        <LedgerSection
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

        <aside className="space-y-6">
          <LedgerSection eyebrow="Derniers gestes" title="Mouvements enregistrés">
            <div className="space-y-4">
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
            <p className="mt-2 text-xs text-ink-soft">L&apos;historique des mouvements est conservé.</p>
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
