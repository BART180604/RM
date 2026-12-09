"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { createCashSession } from "@/features/cash/services/cash-rules";
import { saveCashSession } from "@/features/cash/services/local-cash-sessions";
import type { CashSession } from "@/features/cash/types/cash.types";
import { ArrowRightIcon, CheckIcon, FinanceIcon } from "@/shared/components/icons";
import { Button, DemoNote, EditorialHeader, StatusBadge, TextField } from "@/shared/components/ui";
import { formatXofAmount } from "@/shared/utils/formatPrice";

let fallbackCounter = 0;

function localId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  fallbackCounter += 1;
  return `${prefix}-${Date.now()}-${fallbackCounter}`;
}

export function CashSessionOpenForm() {
  const [openingAmount, setOpeningAmount] = useState("");
  const [operator, setOperator] = useState("");
  const [error, setError] = useState("");
  const [savedSession, setSavedSession] = useState<CashSession | null>(null);
  const openingCents = Number(openingAmount);
  const openingLabel =
    openingAmount.trim().length > 0 && Number.isInteger(openingCents) && openingCents >= 0
      ? formatXofAmount(openingCents, "XOF")
      : "Montant entier requis";

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    try {
      const session = createCashSession({
        id: localId("CASSE-LOCAL"),
        openedAt: new Date().toISOString(),
        openedBy: operator,
        openingAmountCents: Number(openingAmount),
        currency: "XOF",
      });
      saveCashSession(session);
      setSavedSession(session);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "L’ouverture de caisse n’a pas pu être enregistrée.");
    }
  }

  return (
    <div className="space-y-6">
      <EditorialHeader
        kicker="Caisse · ouverture"
        title="Ouvrir la caisse"
        description="Fond initial en unités entières, opérateur identifié, enregistrement ici, sans envoi."
      />

      <div className="flex flex-wrap items-center gap-3">
        <DemoNote />
        <StatusBadge tone="sage">Session ouverte ici</StatusBadge>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(20rem,0.8fr)]">
        <section className="ledger-panel">
          <div className="ledger-panel__head">
            <div>
              <h2 className="ledger-panel__title">Fond d’ouverture</h2>
              <p className="ledger-panel__desc">Contrôlez le montant compté avant d’ouvrir la session.</p>
            </div>
          </div>
          <div className="ledger-panel__body">
            <form onSubmit={submit} className="space-y-4" noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField
                  id="cash-opening-amount"
                  label="Fond initial (F)"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  value={openingAmount}
                  onChange={(event) => setOpeningAmount(event.target.value)}
                  placeholder="10000"
                  required
                />
                <TextField
                  id="cash-opening-operator"
                  label="Opérateur"
                  value={operator}
                  onChange={(event) => setOperator(event.target.value)}
                  placeholder="Nom de la personne"
                  required
                />
              </div>

              {error ? (
                <p className="rounded-2xl bg-danger-surface px-4 py-3 text-sm font-medium text-danger-ink" role="alert">
                  {error}
                </p>
              ) : null}

              <Button type="submit" variant="primary" size="lg" fullWidth>
                Enregistrer l’ouverture
              </Button>
            </form>
          </div>
        </section>

        <div className="space-y-5">
          <section className="ledger-panel">
            <div className="ledger-panel__head">
              <div>
                <h2 className="ledger-panel__title">Session de caisse</h2>
                <p className="ledger-panel__desc">Aucune donnée bancaire ou secrète n’est saisie ici.</p>
              </div>
            </div>
            <div className="ledger-panel__body space-y-3 text-sm text-ink-soft">
              <p>Montant saisi : {openingLabel}</p>
              <p>Opérateur : {operator.trim() || "Non renseigné"}</p>
              <p className="text-xs leading-5">
                La protection anti-doublon est générée ici pour éviter une ouverture en double.
              </p>
            </div>
          </section>

          {savedSession ? (
            <section className="ledger-panel">
              <div className="ledger-panel__head">
                <div>
                  <h2 className="ledger-panel__title">Ouverture enregistrée</h2>
                  <p className="ledger-panel__desc">La session est prête pour les mouvements et la clôture.</p>
                </div>
                <CheckIcon className="h-5 w-5 text-forest-text" />
              </div>
              <div className="ledger-panel__body space-y-4">
                <p className="font-display text-xl text-forest-text tabular-nums">
                  {formatXofAmount(savedSession.openingAmountCents, savedSession.currency)}
                </p>
                <p className="text-sm text-ink">Ouvert par {savedSession.openedBy} · {savedSession.id}</p>
                <div className="flex flex-wrap gap-2">
                  <Link
                    href="/finances/cloture"
                    className="inline-flex min-h-12 items-center gap-2 rounded-pill bg-forest px-5 text-sm font-semibold text-white"
                  >
                    Aller à la clôture
                    <ArrowRightIcon className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/finances"
                    className="inline-flex min-h-12 items-center gap-2 rounded-pill border border-border bg-surface px-5 text-sm font-semibold text-forest-text hover:bg-sage-pale"
                  >
                    <FinanceIcon className="h-4 w-4" />
                    Retour aux finances
                  </Link>
                </div>
              </div>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}
