"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { createCashSession } from "@/features/cash/services/cash-rules";
import { saveCashSession } from "@/features/cash/services/local-cash-sessions";
import type { CashSession } from "@/features/cash/types/cash.types";
import { ArrowRightIcon, CheckIcon, FinanceIcon } from "@/shared/components/icons";
import { Button, Card, CardContent, CardHeader, DemoNote, PageHeader, StatusBadge, TextField } from "@/shared/components/ui";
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
      <PageHeader
        eyebrow="Caisse · FIN-04"
        title="Ouvrir la caisse"
        description="Fond initial en unités entières, opérateur identifié, enregistrement local sans envoi au serveur."
      />

      <div className="flex flex-wrap items-center gap-3">
        <DemoNote />
        <StatusBadge tone="sage">Session ouverte localement</StatusBadge>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(20rem,0.8fr)]">
        <Card>
          <CardHeader
            title="Fond d’ouverture"
            description="Contrôlez le montant compté avant d’ouvrir la session."
          />
          <CardContent>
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

              <Button type="submit" variant="terracotta" size="lg" fullWidth>
                Enregistrer l’ouverture
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader title="Session locale" description="Aucune donnée bancaire ou secrète n’est saisie ici." />
            <CardContent className="space-y-3 text-sm text-ink-soft">
              <p>Montant saisi : {openingLabel}</p>
              <p>Opérateur : {operator.trim() || "Non renseigné"}</p>
              <p className="text-xs leading-5">
                La clé d’idempotence est générée localement pour éviter une ouverture en double.
              </p>
            </CardContent>
          </Card>

          {savedSession ? (
            <Card>
              <CardHeader
                title="Ouverture enregistrée"
                description="La session est prête pour les mouvements et la clôture."
                action={<CheckIcon className="h-5 w-5 text-forest" />}
              />
              <CardContent className="space-y-4">
                <p className="font-display text-xl text-forest tabular-nums">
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
                    className="inline-flex min-h-12 items-center gap-2 rounded-pill border border-border bg-surface px-5 text-sm font-semibold text-forest hover:bg-sage-pale"
                  >
                    <FinanceIcon className="h-4 w-4" />
                    Retour aux finances
                  </Link>
                </div>
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
