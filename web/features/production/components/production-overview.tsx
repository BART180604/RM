"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { useLocalMenu } from "@/features/catalog/hooks/use-local-menu";
import { useLocalDrafts } from "@/features/orders/hooks/use-local-drafts";
import { demoOrders } from "@/features/orders/services/demo-orders";
import { ArrowRightIcon, PlusIcon, ProductionIcon } from "@/shared/components/icons";
import { Button, Card, CardContent, CardHeader, DemoNote, EmptyState, StatusBadge, TextField } from "@/shared/components/ui";
import {
  demoDeclarations,
  demoProductionBatches,
  demoProductionLinks,
  demoProductionPlans,
} from "../services/demo-production";
import { savePlanDraft } from "../services/local-productions";
import {
  calculateProductionSummary,
  createAnticipatedPlan,
  serviceDateFromTimestamp,
  serviceLabelFromTimestamp,
} from "../services/production-rules";
import type { ProductionPlanView, ProductionServiceLabel } from "../types/production.types";
import { useLocalProductionState } from "../hooks/use-local-productions";
import { ProductionHero } from "./production-hero";

type ServiceFilter = "Tous" | ProductionServiceLabel;

const serviceFilters: ServiceFilter[] = ["Tous", "Déjeuner", "Dîner"];
const demoServiceDate = "2026-11-29";

function QuantityBlock({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <div className="rounded-2xl border border-border bg-inset px-3 py-2.5">
      <dt className="eyebrow text-ink-soft">{label}</dt>
      <dd className="mt-1 font-display text-xl leading-none text-forest tabular-nums">{value}</dd>
      {hint ? <p className="mt-1 text-xs text-ink-soft">{hint}</p> : null}
    </div>
  );
}

export function ProductionOverview() {
  const local = useLocalProductionState();
  const drafts = useLocalDrafts();
  const { allItems: menuItems } = useLocalMenu();
  const availableMenu = useMemo(
    () => menuItems.filter((item) => item.availability === "DISPONIBLE"),
    [menuItems],
  );
  const [service, setService] = useState<ServiceFilter>("Tous");
  const [search, setSearch] = useState("");
  const [productId, setProductId] = useState(availableMenu[0]?.id ?? "");
  const [quantity, setQuantity] = useState("");
  const [message, setMessage] = useState("");

  const plans: ProductionPlanView[] = [...local.plans, ...demoProductionPlans];
  const batches = [...local.records.map((record) => record.batch), ...demoProductionBatches];
  const declarations = [...local.records.flatMap((record) => record.declarations), ...demoDeclarations];
  const orders = [...drafts, ...demoOrders];

  const filtered = plans.filter((plan) => {
    const matchesService = service === "Tous" || plan.serviceLabel === service;
    const term = search.trim().toLocaleLowerCase("fr-FR");
    const matchesSearch = term.length === 0 || plan.productName.toLocaleLowerCase("fr-FR").includes(term);
    return matchesService && matchesSearch;
  });

  const summaries = filtered.map((plan) => ({
    plan,
    summary: calculateProductionSummary({ plan, batches, links: demoProductionLinks, declarations }),
  }));
  const totals = summaries.reduce(
    (acc, { summary }) => ({
      targetQuantity: acc.targetQuantity + summary.targetQuantity,
      preparedQuantity: acc.preparedQuantity + summary.preparedQuantity,
      suggestedQuantity: acc.suggestedQuantity + summary.suggestedQuantity,
    }),
    { targetQuantity: 0, preparedQuantity: 0, suggestedQuantity: 0 },
  );

  function submitAnticipatedPlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const item = menuItems.find((entry) => entry.id === productId);
    if (!item) {
      setMessage("Choisissez un produit du catalogue.");
      return;
    }
    if (item.availability !== "DISPONIBLE") {
      setMessage("Ce plat est indisponible : choisissez un plat en service.");
      return;
    }
    try {
      const now = new Date().toISOString();
      const plan = createAnticipatedPlan({
        id: `PROD-LOCAL-${crypto.randomUUID()}`,
        idempotencyKey: crypto.randomUUID(),
        productId: item.id,
        productName: item.name,
        serviceDate: demoServiceDate,
        serviceLabel: "Déjeuner",
        targetQuantity: Number(quantity),
        createdAt: now,
      });
      savePlanDraft(plan);
      setQuantity("");
      setMessage(`${plan.productName} : ${plan.targetQuantity} parts prévues sans commande.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "La production anticipée n’a pas pu être enregistrée.");
    }
  }

  return (
    <div className="space-y-6">
      <ProductionHero
        serviceDate={demoServiceDate}
        planCount={filtered.length}
        targetQuantity={totals.targetQuantity}
        preparedQuantity={totals.preparedQuantity}
        suggestedQuantity={totals.suggestedQuantity}
      />

      <div className="page-reveal__item relative z-10 -mt-6 lg:-mt-10" style={{ animationDelay: "120ms" }}>
        <Card className="shadow-soft">
          <CardHeader
            title="Prévoir sans commande"
            description="Une production anticipée reste modifiable et n’est présentée comme une décision que lorsqu’elle est validée."
            action={
              <div className="flex flex-wrap gap-2">
                <DemoNote />
                <StatusBadge tone="lavender">Brouillon ici</StatusBadge>
              </div>
            }
          />
          <CardContent>
            <form onSubmit={submitAnticipatedPlan} className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_8rem_auto] sm:items-end">
              <div className="space-y-2">
                <label htmlFor="anticipated-product" className="block text-sm font-semibold text-ink">
                  Produit
                </label>
                <select
                  id="anticipated-product"
                  value={productId}
                  onChange={(event) => setProductId(event.target.value)}
                  className="min-h-12 w-full rounded-2xl border border-border bg-surface px-4 py-3 text-sm text-ink focus:border-brand"
                >
                  {availableMenu.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>
              <TextField
                id="anticipated-quantity"
                label="Parts prévues"
                type="number"
                min={1}
                step={1}
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
                placeholder="6"
              />
              <Button type="submit" variant="terracotta" className="whitespace-nowrap">
                <PlusIcon className="h-4 w-4" />
                Prévoir
              </Button>
            </form>
            {message ? <p className="mt-3 text-sm font-semibold text-forest" role="status">{message}</p> : null}
          </CardContent>
        </Card>
      </div>

      <div className="page-reveal__item" style={{ animationDelay: "180ms" }}>
        <Card>
          <form
            onSubmit={(event) => event.preventDefault()}
            className="grid gap-3 border-b border-border px-5 py-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,12rem)]"
          >
            <TextField
              id="production-search"
              label="Rechercher un plat"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Nom du plat"
            />
            <div className="space-y-2">
              <label htmlFor="production-service" className="block text-sm font-semibold text-ink">
                Service
              </label>
              <select
                id="production-service"
                value={service}
                onChange={(event) => setService(event.target.value as ServiceFilter)}
                className="min-h-12 w-full rounded-2xl border border-border bg-surface px-4 py-3 text-sm text-ink focus:border-brand"
              >
                {serviceFilters.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </div>
          </form>

          <CardContent className="grid gap-4 lg:grid-cols-2">
            {filtered.length === 0 ? (
              <EmptyState
                icon={<ProductionIcon className="h-8 w-8" />}
                title="Aucune production affichée"
                description="Modifiez le service, la recherche ou prévoyez une production anticipée."
              />
            ) : (
              summaries.map(({ plan, summary }, index) => {
                const progress = summary.targetQuantity === 0
                  ? 0
                  : Math.min(100, Math.round((summary.preparedQuantity / summary.targetQuantity) * 100));
                const localPlan = local.plans.some((item) => item.id === plan.id);
                const sources = orders.filter(
                  (order) =>
                    serviceDateFromTimestamp(order.createdAt) === plan.serviceDate &&
                    serviceLabelFromTimestamp(order.createdAt) === plan.serviceLabel,
                );

                return (
                  <article
                    key={plan.id}
                    style={{ animationDelay: `${240 + Math.min(index, 5) * 60}ms` }}
                    className={`texture-grain page-reveal__item relative overflow-hidden rounded-card border p-4 transition-[transform,box-shadow,border-color] duration-200 ease-editorial hover:-translate-y-0.5 hover:border-sage/60 hover:shadow-soft active:scale-[0.995] ${
                      index === 0 ? "bg-surface shadow-soft lg:col-span-2" : "bg-inset"
                    }`}
                  >
                    {index === 0 ? <span className="absolute inset-y-0 left-0 w-1 bg-terracotta" aria-hidden="true" /> : null}
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-display text-xl text-ink">{plan.productName}</p>
                          {summary.anticipated ? <StatusBadge tone="lavender">Anticipée</StatusBadge> : null}
                          {plan.confirmedAt === null ? <StatusBadge tone="warning">À confirmer</StatusBadge> : null}
                          {localPlan ? <StatusBadge tone="sage">Brouillon ici</StatusBadge> : null}
                          {!localPlan ? <StatusBadge tone="neutral">Exemple</StatusBadge> : null}
                        </div>
                        <p className="mt-1 text-sm text-ink-soft">
                          {plan.serviceLabel} · suggestion : {summary.suggestedQuantity} part
                          {summary.suggestedQuantity > 1 ? "s" : ""} · {sources.length} commande
                          {sources.length > 1 ? "s" : ""} du service
                        </p>
                      </div>
                      <p className="font-display text-2xl leading-none text-forest tabular-nums">
                        {summary.preparedQuantity}/{summary.targetQuantity}
                      </p>
                    </div>

                    <div className="mt-4 h-2 overflow-hidden rounded-pill bg-surface-muted" aria-hidden="true">
                      <div className="h-full rounded-pill bg-forest" style={{ width: `${progress}%` }} />
                    </div>
                    <p className="mt-2 text-xs font-semibold text-ink-soft">
                      {progress}% préparé · {summary.toPrepareQuantity} part{summary.toPrepareQuantity > 1 ? "s" : ""} à faire
                    </p>

                    <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      <QuantityBlock label="Prévu" value={summary.targetQuantity} hint={`Suggestion ${summary.suggestedQuantity}`} />
                      <QuantityBlock label="Préparé" value={summary.preparedQuantity} />
                      <QuantityBlock label="Restant" value={summary.remainingQuantity} hint="Non perdu automatiquement" />
                      <QuantityBlock label="À statuer" value={summary.toReviewQuantity} />
                    </dl>

                    <div className="mt-4 flex flex-wrap justify-end gap-2">
                      <Link
                        href={`/production/${plan.id}`}
                        className="inline-flex min-h-11 items-center gap-2 rounded-pill border border-border bg-surface px-4 text-sm font-semibold text-forest transition-[transform,background-color,box-shadow] duration-200 ease-editorial hover:bg-sage-pale hover:shadow-card active:scale-[0.985]"
                      >
                        Détail de la préparation
                        <ArrowRightIcon className="h-4 w-4" />
                      </Link>
                      <Link
                        href={`/production/${plan.id}/produire`}
                        className="inline-flex min-h-11 items-center gap-2 rounded-pill bg-terracotta px-4 text-sm font-semibold text-white shadow-card transition-[transform,background-color,box-shadow] duration-200 ease-editorial hover:bg-terracotta-strong hover:shadow-float active:scale-[0.985]"
                      >
                        <PlusIcon className="h-4 w-4" />
                        Enregistrer une production
                      </Link>
                    </div>
                  </article>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      <p className="text-xs leading-5 text-ink-soft">
        Les quantités restantes restent à statuer : elles peuvent être suivies comme invendues ou déclarées perdues
        explicitement. Aucune revente automatique n’est proposée.
      </p>
    </div>
  );
}
