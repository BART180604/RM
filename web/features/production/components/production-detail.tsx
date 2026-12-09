"use client";

import Link from "next/link";
import { ArrowRightIcon, CheckIcon, ClockIcon, ProductionIcon } from "@/shared/components/icons";
import { DemoNote, EmptyState, EditorialHeader, StatusBadge } from "@/shared/components/ui";
import { useLocalDrafts } from "@/features/orders/hooks/use-local-drafts";
import { demoOrders } from "@/features/orders/services/demo-orders";
import {
  demoDeclarations,
  demoProductionBatches,
  demoProductionLinks,
  findDemoProductionPlan,
} from "../services/demo-production";
import { formatDisposition, formatServiceDay, formatServiceMoment, formatWasteReason } from "../services/production-labels";
import {
  buildPreparationRows,
  calculateProductionSummary,
  suggestionSourcesForPlan,
} from "../services/production-rules";
import { useLocalProductionState } from "../hooks/use-local-productions";

function Metric({ label, value, detail }: { label: string; value: number; detail: string }) {
  return (
    <div className="rounded-2xl border border-border bg-inset px-4 py-3">
      <p className="eyebrow text-ink-soft">{label}</p>
      <p className="mt-2 font-display text-2xl leading-none text-forest-text tabular-nums">{value}</p>
      <p className="mt-2 text-xs leading-4 text-ink-soft">{detail}</p>
    </div>
  );
}

export function ProductionDetail({ id }: { id: string }) {
  const local = useLocalProductionState();
  const drafts = useLocalDrafts();
  const plan = local.plans.find((item) => item.id === id) ?? findDemoProductionPlan(id) ?? null;

  if (plan === null) {
    return (
      <EmptyState
        icon={<ProductionIcon className="h-8 w-8" />}
        title="Préparation introuvable"
        description="Les productions créées sur cet appareil et les exemples fournis sont visibles ici."
        action={
          <Link
            href="/production"
            className="inline-flex min-h-11 items-center rounded-pill bg-forest px-5 text-sm font-semibold text-white"
          >
            Retour à la production
          </Link>
        }
      />
    );
  }

  const localPlan = local.plans.some((item) => item.id === id);
  const batches = [
    ...local.records.filter((record) => record.planId === id).map((record) => record.batch),
    ...demoProductionBatches.filter((batch) => batch.planId === id),
  ];
  const batchIds = new Set(batches.map((batch) => batch.id));
  const links = demoProductionLinks.filter((link) => batchIds.has(link.batchId));
  const declarations = [
    ...local.records.flatMap((record) => record.declarations),
    ...demoDeclarations,
  ].filter((declaration) => batchIds.has(declaration.batchId));
  const summary = calculateProductionSummary({ plan, batches, links, declarations });
  const orders = [...drafts, ...demoOrders];
  const rows = buildPreparationRows(links, orders, plan.productName);
  const suggestion = suggestionSourcesForPlan(orders, plan.productId, plan.serviceDate, plan.serviceLabel);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <EditorialHeader
          kicker="Production"
          title={plan.productName}
          description={`${plan.serviceLabel} · ${formatServiceDay(plan.serviceDate)} · plan ${plan.id}`}
        />
        <div className="flex flex-wrap items-center gap-3 page-reveal__item" style={{ animationDelay: "280ms" }}>
          <DemoNote />
          {localPlan ? <StatusBadge tone="lavender">Brouillon ici</StatusBadge> : <StatusBadge tone="neutral">Exemple</StatusBadge>}
          {summary.anticipated ? <StatusBadge tone="sage">Production anticipée</StatusBadge> : null}
          <Link
            href={`/production/${plan.id}/produire`}
            className="inline-flex min-h-12 items-center gap-2 rounded-pill bg-terracotta px-5 text-sm font-semibold text-white transition-colors hover:bg-terracotta-strong"
          >
            Enregistrer une production
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border/70 pb-5">
        <div className="page-reveal__item" style={{ animationDelay: "320ms" }}>
          <p className="detail-focus-kicker"><span className="dashboard-focus-pulse" aria-hidden="true" />Restant à statuer</p>
          <p className="detail-focus-number mt-2">{summary.remainingQuantity}</p>
          <p className="mt-2 text-sm text-ink-soft">parts encore à confirmer · {summary.soldQuantity} vendues sur {summary.preparedQuantity} préparées</p>
        </div>
        <p className="page-reveal__item text-sm font-semibold text-forest-text" style={{ animationDelay: "360ms" }}>
          {formatServiceDay(plan.serviceDate)}
        </p>
      </div>

      <section className="ledger-panel">
        <div className="ledger-panel__head">
          <div>
            <h2 className="ledger-panel__title">Quantités suivies séparément</h2>
            <p className="ledger-panel__desc">Prévu, préparé, vendu et restant ne sont pas fusionnés. Le restant n’est pas une perte.</p>
          </div>
          <StatusBadge tone="warning">À statuer : {summary.toReviewQuantity}</StatusBadge>
        </div>
        <div className="ledger-panel__body grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Metric label="Prévu" value={summary.targetQuantity} detail={`Suggestion : ${summary.suggestedQuantity} parts`} />
          <Metric label="Préparé" value={summary.preparedQuantity} detail={`${batches.length} lot${batches.length > 1 ? "s" : ""} enregistré${batches.length > 1 ? "s" : ""}`} />
          <Metric label="Vendu" value={summary.soldQuantity} detail="Portions remises explicitement" />
          <Metric label="Restant" value={summary.remainingQuantity} detail={`Dont ${summary.reservedPendingQuantity} réservées en attente`} />
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(20rem,0.8fr)]">
        <div className="space-y-5">
          <section className="ledger-panel">
            <div className="ledger-panel__head">
              <div>
                <h2 className="ledger-panel__title">Commandes à préparer</h2>
                <p className="ledger-panel__desc">Les options et instructions proviennent des lignes figées au moment de la commande.</p>
              </div>
              <StatusBadge tone="neutral">{rows.length} affectation{rows.length > 1 ? "s" : ""}</StatusBadge>
            </div>
            <div className="ledger-panel__body space-y-3">
              {rows.length === 0 ? (
                <p className="ledger-panel__empty">
                  Aucune commande affectée à ce plat. La préparation peut rester anticipée.
                </p>
              ) : (
                rows.map((row) => (
                  <article key={row.id} className="rounded-2xl border border-border bg-inset p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-display text-lg text-ink">
                          {row.quantity} × {row.productName}
                        </p>
                        <p className="mt-1 text-sm text-ink-soft">{row.customerLabel} · {row.orderId}</p>
                      </div>
                      <StatusBadge tone={row.preserved ? "sage" : "neutral"}>
                        {row.preserved ? "Snapshot conservé" : "Copie de l'exemple"}
                      </StatusBadge>
                    </div>
                    {row.options.length > 0 ? (
                      <ul className="mt-3 flex flex-wrap gap-2" aria-label="Personnalisations">
                        {row.options.map((option) => (
                          <li key={`${row.id}-${option.groupId}-${option.choiceId}`}>
                            <StatusBadge tone="neutral">
                              {option.groupLabel} : {option.choiceLabel}
                            </StatusBadge>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    {row.instruction ? (
                      <p className="mt-3 rounded-2xl bg-surface px-3 py-2 text-sm text-ink">
                        Instruction : {row.instruction}
                      </p>
                    ) : null}
                    <div className="mt-3 flex justify-end">
                      <Link
                        href={`/commandes/${row.orderId}`}
                        className="inline-flex min-h-11 items-center gap-2 rounded-pill border border-border bg-surface px-4 text-sm font-semibold text-forest-text transition-colors hover:bg-sage-pale"
                      >
                        Voir la commande
                        <ArrowRightIcon className="h-4 w-4" />
                      </Link>
                    </div>
                  </article>
                ))
              )}
            </div>
          </section>

          <section className="ledger-panel">
            <div className="ledger-panel__head">
              <div>
                <h2 className="ledger-panel__title">Lots préparés</h2>
                <p className="ledger-panel__desc">Chaque lot conserve son heure, sa référence et sa date limite si elle est connue.</p>
              </div>
            </div>
            <div className="ledger-panel__body space-y-3">
              {batches.length === 0 ? (
                <p className="ledger-panel__empty">
                  Aucun lot enregistré. Utilisez « Enregistrer une production » pour saisir une quantité produite.
                </p>
              ) : (
                batches.map((batch) => {
                  const batchDeclarations = declarations.filter((declaration) => declaration.batchId === batch.id);
                  return (
                    <article key={batch.id} className="rounded-2xl border border-border bg-inset p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="font-display text-lg text-ink">
                            {batch.producedQuantity} parts · {batch.lotCode ?? "Sans référence"}
                          </p>
                          <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-soft">
                            <ClockIcon className="h-4 w-4" />
                            Préparé à {formatServiceMoment(batch.preparedAt)}
                            {batch.bestBeforeAt ? ` · DLC ${formatServiceMoment(batch.bestBeforeAt)}` : " · DLC non renseignée"}
                          </p>
                        </div>
                        <StatusBadge tone={batch.id.startsWith("LOT-DEMO") ? "neutral" : "lavender"}>
                          {batch.id.startsWith("LOT-DEMO") ? "Exemple" : "Saisi ici"}
                        </StatusBadge>
                      </div>
                      {batchDeclarations.length > 0 ? (
                        <ul className="mt-3 space-y-2">
                          {batchDeclarations.map((declaration) => (
                            <li
                              key={declaration.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-surface px-3 py-2 text-sm"
                            >
                              <span className="font-semibold text-ink">
                                {declaration.quantity} part{declaration.quantity > 1 ? "s" : ""} · {formatDisposition(declaration.disposition)}
                              </span>
                              <span className="text-xs text-ink-soft">
                                {formatWasteReason(declaration.reason)} · {formatServiceMoment(declaration.declaredAt)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-3 text-xs text-ink-soft">
                          Aucune déclaration : le restant de ce lot reste à statuer.
                        </p>
                      )}
                    </article>
                  );
                })
              )}
            </div>
          </section>
        </div>

        <div className="space-y-5">
          <section className="ledger-panel">
            <div className="ledger-panel__head">
              <div>
                <h2 className="ledger-panel__title">Origine de la suggestion</h2>
                <p className="ledger-panel__desc">Suggestion calculée, modifiable, jamais imposée.</p>
              </div>
              <StatusBadge tone="neutral">{suggestion.quantity} parts</StatusBadge>
            </div>
            <div className="ledger-panel__body">
              {suggestion.orderIds.length === 0 ? (
                <p className="text-sm text-ink-soft">
                  Aucune commande confirmée pour ce produit et ce service : la quantité prévue est une anticipation.
                </p>
              ) : (
                <ul className="space-y-2">
                  {suggestion.orderIds.map((orderId) => (
                    <li key={orderId} className="flex items-center justify-between gap-2 rounded-2xl bg-inset px-3 py-2 text-sm">
                      <span className="font-semibold text-ink">{orderId}</span>
                      <CheckIcon className="h-5 w-5 text-success" />
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-4 text-xs leading-5 text-ink-soft">
                Les brouillons et commandes annulées sont exclus. Les quatre états de la commande restent indépendants.
              </p>
            </div>
          </section>

          <section className="ledger-panel">
            <div className="ledger-panel__head">
              <div>
                <h2 className="ledger-panel__title">Restantes à statuer</h2>
                <p className="ledger-panel__desc">Suivre comme invendu ou déclarer une perte : le choix reste à l’exploitant.</p>
              </div>
              <StatusBadge tone="warning">{summary.toReviewQuantity} à statuer</StatusBadge>
            </div>
            <div className="ledger-panel__body space-y-4">
              <dl className="grid grid-cols-2 gap-2">
                <div className="ledger-panel__inset">
                  <dt className="text-xs text-ink-soft">Invendus suivis</dt>
                  <dd className="font-display text-lg text-forest-text tabular-nums">{summary.unsoldQuantity}</dd>
                </div>
                <div className="ledger-panel__inset">
                  <dt className="text-xs text-ink-soft">Pertes déclarées</dt>
                  <dd className="font-display text-lg text-forest-text tabular-nums">{summary.lostQuantity}</dd>
                </div>
              </dl>
              <p className="text-xs leading-5 text-ink-soft">
                {summary.toReviewQuantity > 0
                  ? `${summary.toReviewQuantity} part${summary.toReviewQuantity > 1 ? "s" : ""} peuvent être suivies ou déclarées depuis la saisie de production.`
                  : "Toutes les parts restantes connues ont été suivies ou déclarées."}
              </p>
              <Link
                href={`/production/${plan.id}/produire`}
                className="inline-flex min-h-11 w-full items-center justify-center rounded-pill border border-border bg-surface px-5 text-sm font-semibold text-ink transition-colors hover:bg-surface-muted"
              >
                Ouvrir la saisie
              </Link>
              <p className="text-xs leading-5 text-ink-soft">
                Aucune revente automatique n’est proposée : la décision revient à l’exploitant.
              </p>
            </div>
          </section>

          <section className="ledger-panel">
            <div className="ledger-panel__head">
              <div>
                <h2 className="ledger-panel__title">Historique</h2>
                <p className="ledger-panel__desc">Confirmations et déclarations horodatées.</p>
              </div>
            </div>
            <div className="ledger-panel__body">
              <ul className="space-y-3">
                {plan.confirmedAt ? (
                  <li className="flex gap-3 text-sm">
                    <CheckIcon className="mt-0.5 h-5 w-5 text-success" />
                    <span>
                      Quantité prévue confirmée · {formatServiceMoment(plan.confirmedAt)}
                    </span>
                  </li>
                ) : (
                  <li className="flex gap-3 text-sm text-ink-soft">
                    <ClockIcon className="mt-0.5 h-5 w-5" />
                    <span>Quantité prévue encore à confirmer</span>
                  </li>
                )}
                {declarations.map((declaration) => (
                  <li key={declaration.id} className="flex gap-3 text-sm">
                    <CheckIcon className="mt-0.5 h-5 w-5 text-success" />
                    <span>
                      {formatDisposition(declaration.disposition)} · {declaration.quantity} part
                      {declaration.quantity > 1 ? "s" : ""} · {formatServiceMoment(declaration.declaredAt)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
