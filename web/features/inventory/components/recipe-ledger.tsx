"use client";

import Link from "next/link";
import { useLocalInventory } from "@/features/inventory/hooks/use-local-inventory";
import { demoInventory } from "@/features/inventory/services/demo-inventory";
import {
  formatQuantity,
  recipeCostCents,
} from "@/features/inventory/services/inventory-rules";
import { ArrowRightIcon, RecipeIcon } from "@/shared/components/icons";
import {
  DemoNote,
  LedgerField,
  LedgerFigure,
  LedgerSection,
  SignalStrip,
} from "@/shared/components/ui";
import { formatXofAmount } from "@/shared/utils/formatPrice";

export function RecipeLedger() {
  const local = useLocalInventory();
  const ingredients = [...local.ingredients, ...demoInventory.ingredients];
  const recipes = [...local.recipes, ...demoInventory.recipes];

  return (
    <div className="space-y-10">
      <header className="grid gap-6 border-b-2 border-ink pb-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <p className="eyebrow text-brand page-reveal__item" style={{ animationDelay: "60ms" }}>Recettes · INV-05</p>
          <h1 className="mt-2 font-display text-4xl leading-tight text-ink sm:text-5xl page-reveal__item" style={{ animationDelay: "130ms" }}>
            Une recette est une décision, pas une moyenne.
          </h1>
          <p className="mt-4 max-w-2xl text-sm text-ink-soft page-reveal__item" style={{ animationDelay: "200ms" }}>
            Les quantités et les coûts ci-dessous sont des repères de travail. Ils n&apos;imposent
            ni prix de vente ni automatisation de production.
          </p>
        </div>
        <Link
          href="/stocks"
          className="page-reveal__item inline-flex min-h-11 items-center gap-2 border-b border-ink text-sm font-semibold text-ink transition-colors hover:text-brand"
          style={{ animationDelay: "260ms" }}
        >
          Voir les ingrédients
          <ArrowRightIcon className="h-4 w-4" />
        </Link>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <DemoNote />
        <span className="text-xs text-ink-soft">
          Recettes et coûts indicatifs, à confirmer avec le restaurant.
        </span>
      </div>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(18rem,0.8fr)]">
        <LedgerSection
          index="01"
          eyebrow="Feuilles de recette"
          title="Coût estimé par portion"
          description="Le coût est calculé en unités entières à partir des coûts unitaires saisis. Aucune conversion flottante."
        >
          <div className="space-y-6">
            {recipes.map((recipe, index) => {
              let costCents = 0;
              try {
                costCents = recipeCostCents(recipe, ingredients);
              } catch {
                costCents = 0;
              }
              const perServing = recipe.servings > 0 ? Math.round(costCents / recipe.servings) : costCents;
              return (
                <article
                  key={recipe.id}
                  className="grid gap-5 border-b border-border/70 pb-6 last:border-b-0 sm:grid-cols-[4rem_minmax(0,1fr)_auto] sm:items-start"
                >
                  <div className="flex items-center gap-3 sm:block">
                    <p className="font-display text-4xl leading-none text-brand tabular-nums">
                      {String(index + 1).padStart(2, "0")}
                    </p>
                    <RecipeIcon className="h-5 w-5 text-forest sm:mt-3" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-2xl leading-tight text-ink">{recipe.name}</h3>
                    <p className="mt-1 text-xs text-ink-soft">{recipe.note}</p>
                    <div className="mt-4 grid gap-2 sm:grid-cols-2">
                      {recipe.items.map((item) => {
                        const ingredient = ingredients.find((entry) => entry.id === item.ingredientId);
                        if (!ingredient) {
                          return null;
                        }
                        return (
                          <p key={item.ingredientId} className="text-sm text-ink-soft">
                            <span className="font-semibold text-ink">{ingredient.name}</span> ·{" "}
                            {formatQuantity(item.quantityBaseUnits, ingredient.unit)}
                          </p>
                        );
                      })}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-1 sm:text-right">
                    <LedgerFigure
                      value={formatXofAmount(perServing, "XOF")}
                      label={`Pour ${recipe.servings} portions`}
                      note="Estimation par portion."
                    />
                    <p className="eyebrow text-ink-soft tabular-nums sm:mt-3">
                      Total {formatXofAmount(costCents, "XOF")}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </LedgerSection>

        <aside className="space-y-8">
          <LedgerSection index="02" eyebrow="Usage" title="Ce que la recette ne fait pas">
            <dl>
              <LedgerField
                label="Commande automatique"
                value="Non"
                detail="Les achats restent une décision humaine."
              />
              <LedgerField
                label="Prix de vente"
                value="Non fixé"
                detail="Le coût estimé n'impose pas le prix."
              />
              <LedgerField
                label="Consommation du stock"
                value="Journalisée"
                detail="La sortie de stock se saisit dans le journal des mouvements."
              />
            </dl>
          </LedgerSection>

          <SignalStrip label="À valider sur le terrain" tone="warning">
            Une recette sert à préparer, pas à décider à la place du cuisinier. Les portions et les
            quantités doivent être confirmées par l&apos;exploitant.
          </SignalStrip>
        </aside>
      </div>
    </div>
  );
}
