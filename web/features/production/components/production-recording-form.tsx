"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ArrowRightIcon, CheckIcon, ProductionIcon } from "@/shared/components/icons";
import { Button, DemoNote, EditorialHeader, EmptyState, SelectField, StatusBadge, TextField } from "@/shared/components/ui";
import { findDemoProductionPlan } from "../services/demo-production";
import { saveProductionRecord } from "../services/local-productions";
import { formatServiceDay, formatServiceMoment } from "../services/production-labels";
import {
  calculateProductionSummary,
  createProductionRecord,
  projectProductionSummary,
} from "../services/production-rules";
import type { LeftoverDisposition, ProductionPlanView, WasteReason } from "../types/production.types";
import { useLocalProductionState } from "../hooks/use-local-productions";
import { demoProductionBatches, demoProductionLinks, demoDeclarations } from "../services/demo-production";

const dispositionOptions: { value: LeftoverDisposition; label: string }[] = [
  { value: "SUIVI_INVENDU", label: "Suivre comme invendu" },
  { value: "PERTE", label: "Déclarer une perte" },
];

const reasonOptions: { value: WasteReason; label: string }[] = [
  { value: "OVERPRODUCTION", label: "Surproduction" },
  { value: "SPOILAGE", label: "Détérioration" },
  { value: "PREPARATION_ERROR", label: "Erreur de préparation" },
  { value: "CUSTOMER_RETURN", label: "Retour client" },
  { value: "OTHER", label: "Autre motif" },
];

function toIso(value: string): string {
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) {
    return `${value}:00.000Z`;
  }
  return value;
}

function Projection({ label, value, detail }: { label: string; value: number; detail: string }) {
  return (
    <div className="rounded-2xl border border-border bg-inset px-3 py-3">
      <p className="eyebrow text-ink-soft">{label}</p>
      <p className="mt-2 font-display text-2xl leading-none text-forest-text tabular-nums">{value}</p>
      <p className="mt-2 text-xs leading-4 text-ink-soft">{detail}</p>
    </div>
  );
}

export function ProductionRecordingForm({ id }: { id: string }) {
  const local = useLocalProductionState();
  const plan = local.plans.find((item) => item.id === id) ?? findDemoProductionPlan(id) ?? null;
  const [quantity, setQuantity] = useState("");
  const [preparedAt, setPreparedAt] = useState("2026-11-29T10:30");
  const [lotCode, setLotCode] = useState("");
  const [bestBeforeAt, setBestBeforeAt] = useState("");
  const [hasDeclaration, setHasDeclaration] = useState(false);
  const [declarationQuantity, setDeclarationQuantity] = useState("");
  const [disposition, setDisposition] = useState<LeftoverDisposition>("SUIVI_INVENDU");
  const [reason, setReason] = useState<WasteReason>("OVERPRODUCTION");
  const [message, setMessage] = useState("");
  const [savedId, setSavedId] = useState<string | null>(null);

  if (plan === null) {
    return (
      <EmptyState
        icon={<ProductionIcon className="h-8 w-8" />}
        title="Préparation introuvable"
        description="Sélectionnez une production depuis la vue quotidienne pour enregistrer une quantité produite."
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

  const currentPlan: ProductionPlanView = plan;
  const batches = [
    ...local.records.filter((record) => record.planId === id).map((record) => record.batch),
    ...demoProductionBatches.filter((batch) => batch.planId === id),
  ];
  const declarations = [
    ...local.records.flatMap((record) => record.declarations),
    ...demoDeclarations,
  ].filter((declaration) => batches.some((batch) => batch.id === declaration.batchId));
  const summary = calculateProductionSummary({ plan, batches, links: demoProductionLinks, declarations });
  const projected = projectProductionSummary(
    summary,
    Number(quantity),
    hasDeclaration ? { quantity: Number(declarationQuantity), disposition } : null,
  );

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const now = new Date().toISOString();
      const record = createProductionRecord({
        id: `LOT-LOCAL-${crypto.randomUUID()}`,
        idempotencyKey: crypto.randomUUID(),
        plan: currentPlan,
        quantity: Number(quantity),
        preparedAt: toIso(preparedAt),
        lotCode,
        bestBeforeAt: toIso(bestBeforeAt),
        declaration: hasDeclaration
          ? { quantity: Number(declarationQuantity), disposition, reason }
          : null,
        availableToReview: summary.toReviewQuantity,
        createdAt: now,
      });
      saveProductionRecord(record);
      setSavedId(record.id);
      setMessage(
        hasDeclaration
          ? `${record.batch.producedQuantity} parts enregistrées · ${declarationQuantity} part${Number(declarationQuantity) > 1 ? "s" : ""} ${disposition === "PERTE" ? "déclarée" : "suivie"}.`
          : `${record.batch.producedQuantity} parts enregistrées. Le restant reste à statuer.`,
      );
      setQuantity("");
      setDeclarationQuantity("");
      setHasDeclaration(false);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "La saisie n’a pas pu être enregistrée.");
    }
  }

  return (
    <div className="space-y-6">
      <EditorialHeader
        kicker="Production"
        title="Enregistrer les quantités produites"
        description={`${plan.productName} · ${plan.serviceLabel} · ${formatServiceDay(plan.serviceDate)}`}
      />

      <div className="flex flex-wrap items-center gap-3">
        <DemoNote />
        <StatusBadge tone="sage">Brouillon ici</StatusBadge>
        <StatusBadge tone="warning">Le restant n’est pas une perte automatique</StatusBadge>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(20rem,0.8fr)]">
        <section className="ledger-panel">
          <div className="ledger-panel__head">
            <div>
              <h2 className="ledger-panel__title">Nouveau lot</h2>
              <p className="ledger-panel__desc">Quantité entière, heure de préparation et référence du lot.</p>
            </div>
            <StatusBadge tone="neutral">{plan.targetQuantity} parts prévues</StatusBadge>
          </div>
          <div className="ledger-panel__body">
            <form onSubmit={submit} className="space-y-4" noValidate>
              <div className="grid gap-3 sm:grid-cols-2">
                <TextField
                  id="produced-quantity"
                  label="Quantité produite"
                  type="number"
                  min={1}
                  step={1}
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                  placeholder="8"
                />
                <TextField
                  id="prepared-at"
                  label="Heure de préparation"
                  type="datetime-local"
                  value={preparedAt}
                  onChange={(event) => setPreparedAt(event.target.value)}
                />
                <TextField
                  id="lot-code"
                  label="Référence du lot"
                  value={lotCode}
                  onChange={(event) => setLotCode(event.target.value)}
                  placeholder="RIZ-29B"
                />
                <TextField
                  id="best-before-at"
                  label="Date limite (facultatif)"
                  type="datetime-local"
                  value={bestBeforeAt}
                  onChange={(event) => setBestBeforeAt(event.target.value)}
                />
              </div>

              <fieldset className="rounded-2xl border border-border bg-inset p-4">
                <legend className="px-1 text-sm font-semibold text-ink">Déclarer un restant (facultatif)</legend>
                <label className="flex min-h-11 items-center gap-3 text-sm font-semibold text-ink">
                  <input
                    type="checkbox"
                    checked={hasDeclaration}
                    onChange={(event) => setHasDeclaration(event.target.checked)}
                    className="h-5 w-5 accent-forest"
                  />
                  Une partie du restant doit être suivie ou déclarée
                </label>
                {hasDeclaration ? (
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <TextField
                      id="declaration-quantity"
                      label="Quantité concernée"
                      type="number"
                      min={1}
                      step={1}
                      value={declarationQuantity}
                      onChange={(event) => setDeclarationQuantity(event.target.value)}
                      placeholder="2"
                    />
                    <SelectField
                      id="declaration-disposition"
                      label="Situation"
                      value={disposition}
                      onChange={(event) => setDisposition(event.target.value as LeftoverDisposition)}
                      options={dispositionOptions}
                    />
                    <SelectField
                      id="declaration-reason"
                      label="Motif"
                      value={reason}
                      onChange={(event) => setReason(event.target.value as WasteReason)}
                      options={reasonOptions}
                    />
                  </div>
                ) : null}
                <p className="mt-3 text-xs leading-5 text-ink-soft">
                  Sans déclaration, les parts restantes restent visibles comme « à statuer ». La décision appartient à
                  l’exploitant.
                </p>
              </fieldset>

              {message ? (
                <p className="flex items-start gap-2 rounded-2xl bg-sage-pale px-4 py-3 text-sm font-semibold text-forest-strong-text" role="status">
                  <CheckIcon className="h-5 w-5" />
                  {message}
                </p>
              ) : null}

              <div className="flex flex-wrap gap-2">
                <Button type="submit" variant="primary" size="lg">
                  Enregistrer le lot
                </Button>
                {savedId ? (
                  <Link
                    href={`/production/${plan.id}`}
                    className="inline-flex min-h-12 items-center gap-2 rounded-pill border border-border bg-surface px-5 text-sm font-semibold text-forest-text transition-colors hover:bg-sage-pale"
                  >
                    Voir la préparation
                    <ArrowRightIcon className="h-4 w-4" />
                  </Link>
                ) : null}
              </div>
            </form>
          </div>
        </section>

        <div className="space-y-5">
          <section className="ledger-panel">
            <div className="ledger-panel__head">
              <div>
                <h2 className="ledger-panel__title">Contrôle avant enregistrement</h2>
                <p className="ledger-panel__desc">Calculé à partir de la saisie, sans modifier la commande ni le catalogue.</p>
              </div>
            </div>
            <div className="ledger-panel__body grid grid-cols-2 gap-2">
              <Projection label="Préparé après" value={projected.preparedQuantity} detail={`Déjà ${summary.preparedQuantity}`} />
              <Projection label="Restant après" value={projected.remainingQuantity} detail={`Déjà ${summary.remainingQuantity}`} />
              <Projection label="À statuer" value={projected.toReviewQuantity} detail={`Déjà ${summary.toReviewQuantity}`} />
              <Projection label="Vendu" value={summary.soldQuantity} detail="Saisi à la remise" />
            </div>
          </section>

          <section className="ledger-panel">
            <div className="ledger-panel__head">
              <div>
                <h2 className="ledger-panel__title">État actuel</h2>
                <p className="ledger-panel__desc">Rappel des quantités déjà connues.</p>
              </div>
            </div>
            <div className="ledger-panel__body">
              <dl className="space-y-2 text-sm">
                <div className="flex items-center justify-between gap-3 rounded-2xl bg-inset px-3 py-2">
                  <dt className="text-ink-soft">Prévu</dt>
                  <dd className="font-display text-lg text-forest-text tabular-nums">{summary.targetQuantity}</dd>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-2xl bg-inset px-3 py-2">
                  <dt className="text-ink-soft">Suggestion</dt>
                  <dd className="font-display text-lg text-forest-text tabular-nums">{summary.suggestedQuantity}</dd>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-2xl bg-inset px-3 py-2">
                  <dt className="text-ink-soft">Réservé en attente</dt>
                  <dd className="font-display text-lg text-forest-text tabular-nums">{summary.reservedPendingQuantity}</dd>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-2xl bg-inset px-3 py-2">
                  <dt className="text-ink-soft">Dernier lot</dt>
                  <dd className="text-right font-semibold text-ink">
                    {batches.length > 0 ? formatServiceMoment(batches[0]!.preparedAt) : "Aucun"}
                  </dd>
                </div>
              </dl>
              <p className="mt-4 text-xs leading-5 text-ink-soft">
                Aucune quantité n’est transmise au restaurant : l’enregistrement reste sur cet appareil et sans doublon.
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
