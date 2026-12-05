"use client";

import { useMemo, useState } from "react";
import { buildServiceJournal, formatJournalDay, reportMethodLabel, serviceDay } from "@/features/analytics/services/analytics-rules";
import { demoOrders, useLocalDrafts } from "@/features/orders";
import { demoPayments, useLocalPayments } from "@/features/payments";
import { demoCashSessions, useLocalCashSessions } from "@/features/cash";
import { useLocalProductionState } from "@/features/production/hooks/use-local-productions";
import {
  demoDeclarations,
  demoProductionBatches,
  demoProductionPlans,
} from "@/features/production/services/demo-production";
import { computeVariance, demoInventory, useLocalInventory } from "@/features/inventory";
import type { JournalAlert, JournalEntry } from "@/features/analytics/types/analytics.types";
import {
  AlertIcon,
  CheckIcon,
  ClockIcon,
  FinanceIcon,
  OrdersIcon,
  ProductionIcon,
  StockIcon,
} from "@/shared/components/icons";
import {
  DemoNote,
  LedgerFigure,
  LedgerField,
  LedgerSection,
  SignalStrip,
} from "@/shared/components/ui";
import { formatXofAmount } from "@/shared/utils/formatPrice";

const defaultDay = serviceDay(demoOrders[0]?.createdAt ?? "2026-11-29T12:00:00.000Z");

const demoProductionRecords = demoProductionPlans.flatMap((plan) => {
  const batch = demoProductionBatches.find((item) => item.planId === plan.id);
  if (!batch) {
    return [];
  }
  return [
    {
      id: `DEMO-${plan.id}`,
      serviceDate: plan.serviceDate,
      serviceLabel: plan.serviceLabel,
      productName: plan.productName,
      batch,
      declarations: demoDeclarations.filter((declaration) => declaration.batchId === batch.id),
    },
  ];
});

const sectionLabels: Record<JournalEntry["section"], string> = {
  commandes: "Commandes",
  paiements: "Paiements",
  caisse: "Caisse",
  production: "Production",
  stock: "Stock",
};

function money(value: number | null): string {
  if (value === null) {
    return "—";
  }
  return `${value < 0 ? "-" : ""}${formatXofAmount(Math.abs(value))}`;
}

function countLabel(value: number | null, singular: string, plural: string): string {
  if (value === null) {
    return "—";
  }
  return `${value} ${value === 1 ? singular : plural}`;
}

function entryTime(at: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Africa/Porto-Novo",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(at));
}

function AlertLine({ alert }: { alert: JournalAlert }) {
  const Icon = alert.tone === "warning" || alert.tone === "danger" ? AlertIcon : CheckIcon;
  return (
    <li className="flex gap-3 border-b border-border/70 py-4 last:border-b-0">
      <Icon className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
      <div>
        <p className="text-sm font-semibold text-ink">{alert.label}</p>
        <p className="mt-1 text-xs leading-5 text-ink-soft">{alert.detail}</p>
      </div>
    </li>
  );
}

export function JournalOverview() {
  const drafts = useLocalDrafts();
  const paymentsState = useLocalPayments();
  const cashSessions = useLocalCashSessions();
  const productionState = useLocalProductionState();
  const inventoryState = useLocalInventory();
  const [day, setDay] = useState(defaultDay);

  const journal = useMemo(() => {
    const ingredients = [...inventoryState.ingredients, ...demoInventory.ingredients];
    const movements = [...inventoryState.movements, ...demoInventory.movements];
    const stockCounts = [...inventoryState.counts, ...demoInventory.counts].map((item) => ({
      id: item.id,
      countedAt: item.countedAt,
      lines: computeVariance(item.lines, ingredients, movements).map((line) => ({
        differenceBaseUnits: line.differenceBaseUnits,
        explained: line.explained,
        estimatedValueCents: line.estimatedValueCents,
      })),
    }));

    return buildServiceJournal(
      {
        orders: [...drafts, ...demoOrders],
        payments: [...paymentsState.payments, ...demoPayments],
        corrections: paymentsState.corrections,
        cashSessions: [...cashSessions, ...demoCashSessions],
        productionRecords: [...productionState.records, ...demoProductionRecords],
        stockCounts,
      },
      day,
    );
  }, [day, drafts, paymentsState, cashSessions, productionState, inventoryState]);

  return (
    <div className="space-y-10">
      <header className="grid gap-6 border-b-2 border-ink pb-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <p className="eyebrow text-brand">Rapports · DASH-02 à DASH-04</p>
          <h1 className="mt-2 max-w-3xl font-display text-4xl leading-[1.05] text-ink sm:text-5xl">
            Un journal, pas un mur de chiffres.
          </h1>
          <p className="mt-4 max-w-2xl text-sm text-ink-soft">
            Chaque ligne garde sa source. Les commandes, les encaissements, la caisse, la production
            et le stock restent des écritures distinctes, même quand elles concernent le même
            service.
          </p>
        </div>
        <div className="min-w-[15rem]">
          <label htmlFor="journal-day" className="eyebrow text-ink-soft">
            Jour de service · Porto-Novo
          </label>
          <input
            id="journal-day"
            type="date"
            value={day}
            onChange={(event) => setDay(event.target.value)}
            className="mt-2 min-h-12 w-full rounded-2xl border border-border bg-surface px-4 text-sm text-ink focus:border-brand"
          />
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <DemoNote />
        <span className="text-xs text-ink-soft">
          Agrégation des écritures affichées : aucun rapprochement définitif n’est affirmé ici.
        </span>
      </div>

      <SignalStrip label={formatJournalDay(day)} tone="neutral">
        Lecture des écritures enregistrées sur cet appareil pour ce jour de service.
      </SignalStrip>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.45fr)_minmax(18rem,0.75fr)]">
        <div className="space-y-10">
          <LedgerSection
            index="01"
            eyebrow="DASH-04 · journal"
            title="Ce qui a été écrit, dans l’ordre"
            description="Les lignes en attente, les corrections et les écarts restent visibles à côté des montants confirmés."
          >
            {journal.entries.length === 0 ? (
              <div className="border-b border-border/70 py-6 text-sm text-ink-soft">
                Aucune écriture sur cet appareil pour ce jour. Choisir une autre date permet de lire un
                service enregistré.
              </div>
            ) : (
              journal.entries.map((entry) => (
                <article
                  key={entry.id}
                  className="grid gap-2 border-b border-border/70 py-4 last:border-b-0 sm:grid-cols-[7rem_minmax(0,1fr)_auto] sm:items-baseline sm:gap-4"
                >
                  <div>
                    <p className="eyebrow text-brand">{entryTime(entry.at)}</p>
                    <p className="mt-1 text-xs text-ink-soft">{sectionLabels[entry.section]}</p>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-ink">{entry.label}</p>
                    <p className="mt-1 text-xs leading-5 text-ink-soft">{entry.detail}</p>
                  </div>
                  <div className="text-left tabular-nums sm:text-right">
                    {entry.amountCents !== null ? (
                      <p className="font-display text-lg text-ink">{money(entry.amountCents)}</p>
                    ) : null}
                    {entry.quantity !== null ? (
                      <p className="text-xs text-ink-soft">
                        {countLabel(entry.quantity, "unité", "unités")}
                      </p>
                    ) : null}
                  </div>
                </article>
              ))
            )}
          </LedgerSection>

          <LedgerSection
            index="02"
            eyebrow="DASH-02 · activité"
            title="Repères du service"
            description="Les deux premiers chiffres ne sont pas comparables : l’un mesure des commandes, l’autre des paiements confirmés."
          >
            <div className="grid gap-6 sm:grid-cols-2">
              <LedgerFigure
                value={money(journal.orders.confirmedValueCents)}
                label="Valeur des commandes confirmées"
                note={`${countLabel(journal.orders.confirmed, "commande", "commandes")}, hors brouillons et annulations`}
                tone="success"
              />
              <LedgerFigure
                value={money(journal.payments.confirmedCents)}
                label="Encaissements confirmés"
                note="Caisse et prestataire confirmé seulement"
                tone="success"
              />
              <LedgerFigure
                value={money(journal.payments.pendingCents)}
                label="En attente de confirmation"
                note="Jamais compté comme encaissement"
                tone={journal.payments.pendingCents > 0 ? "warning" : "neutral"}
              />
              <LedgerFigure
                value={money(journal.corrections.amountCents)}
                label="Corrections tracées"
                note={`${countLabel(journal.corrections.count, "écriture", "écritures")}, sans écraser l’origine`}
                tone={journal.corrections.count > 0 ? "warning" : "neutral"}
              />
            </div>
          </LedgerSection>
        </div>

        <aside className="space-y-8">
          <LedgerSection
            index="03"
            eyebrow="DASH-03 · alertes"
            title="Points à regarder"
            description="Une alerte nomme le problème ; la couleur ne porte jamais seule l’information."
          >
            <ul>
              {journal.alerts.map((alert) => (
                <AlertLine key={alert.id} alert={alert} />
              ))}
            </ul>
          </LedgerSection>

          <LedgerSection index="04" eyebrow="Sources" title="Ce qui est présent">
            <dl>
              <LedgerField
                label="Commandes"
                value={journal.completeness.orders ? "Écritures présentes" : "Aucune écriture"}
              />
              <LedgerField
                label="Paiements"
                value={journal.completeness.payments ? "Écritures présentes" : "Aucune écriture"}
              />
              <LedgerField
                label="Caisse"
                value={journal.completeness.cash ? "Écritures présentes" : "Aucune écriture"}
              />
              <LedgerField
                label="Production"
                value={journal.completeness.production ? "Écritures présentes" : "Aucune écriture"}
              />
              <LedgerField
                label="Inventaire"
                value={journal.completeness.stock ? "Écritures présentes" : "Aucune écriture"}
              />
            </dl>
          </LedgerSection>
        </aside>
      </div>

      <div className="grid gap-10 lg:grid-cols-2">
        <LedgerSection index="05" eyebrow="Moyens de paiement" title="Lecture par canal">
          {journal.completeness.payments ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[30rem] border-collapse">
                <thead>
                  <tr className="border-b border-ink text-left">
                    <th scope="col" className="py-3 text-sm font-semibold text-ink">Canal</th>
                    <th scope="col" className="py-3 text-right text-sm font-semibold text-ink">Confirmé</th>
                    <th scope="col" className="py-3 text-right text-sm font-semibold text-ink">En attente</th>
                  </tr>
                </thead>
                <tbody>
                  {journal.payments.byMethod.map((item) => (
                    <tr key={item.method} className="border-b border-border/70">
                      <th scope="row" className="py-3 text-left text-sm font-normal text-ink">
                        <span className="inline-flex items-center gap-2">
                          <FinanceIcon className="h-4 w-4 text-brand" />
                          {reportMethodLabel(item.method)}
                        </span>
                      </th>
                      <td className="py-3 text-right text-sm tabular-nums text-ink">{money(item.confirmedCents)}</td>
                      <td className="py-3 text-right text-sm tabular-nums text-ink-soft">{money(item.pendingCents)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="border-b border-border/70 py-6 text-sm text-ink-soft">
              Aucun paiement enregistré pour ce jour.
            </p>
          )}
        </LedgerSection>

        <LedgerSection index="06" eyebrow="Production et stock" title="Quantités, pas suppositions">
          <div className="grid gap-6 sm:grid-cols-2">
            <LedgerFigure
              value={countLabel(journal.production.preparedQuantity, "portion", "portions")}
              label="Préparé"
              note="Quantité déclarée en cuisine"
            />
            <LedgerFigure
              value={countLabel(journal.production.trackedUnsoldQuantity, "portion", "portions")}
              label="Invendu suivi"
              note="Décision humaine conservée"
              tone="warning"
            />
            <LedgerFigure
              value={countLabel(journal.production.lostQuantity, "portion", "portions")}
              label="Perte déclarée"
              note="Aucune revente automatique"
              tone={journal.production.lostQuantity > 0 ? "warning" : "neutral"}
            />
            <LedgerFigure
              value={money(journal.stock.unexplainedValueCents)}
              label="Écart d’inventaire non expliqué"
              note={`${countLabel(journal.stock.unexplainedLines, "ligne", "lignes")} · valeur estimée`}
              tone={journal.stock.unexplainedLines > 0 ? "warning" : "neutral"}
            />
          </div>
          <div className="mt-6 flex flex-wrap gap-4 text-xs text-ink-soft">
            <span className="inline-flex items-center gap-2">
              <ProductionIcon className="h-4 w-4 text-brand" />
              Production lue séparément des ventes
            </span>
            <span className="inline-flex items-center gap-2">
              <StockIcon className="h-4 w-4 text-brand" />
              Stock théorique distinct du comptage physique
            </span>
            <span className="inline-flex items-center gap-2">
              <OrdersIcon className="h-4 w-4 text-brand" />
              Hors ligne : aucune confirmation officielle simulée
            </span>
            <span className="inline-flex items-center gap-2">
              <ClockIcon className="h-4 w-4 text-brand" />
              Fuseau Africa/Porto-Novo
            </span>
          </div>
        </LedgerSection>
      </div>
    </div>
  );
}
