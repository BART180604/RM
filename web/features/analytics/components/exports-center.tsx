"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useLocalPayments } from "@/features/payments";
import { demoPayments } from "@/features/payments/services/demo-payments";
import { paymentMethodLabel } from "@/features/payments/services/payment-rules";
import { useLocalExpenses } from "@/features/expenses";
import { demoExpenses } from "@/features/expenses/services/demo-expenses";
import {
  expensesToCsv,
  formatExpenseDay,
} from "@/features/expenses/services/expense-rules";
import { useLocalCashSessions } from "@/features/cash";
import { demoCashSessions } from "@/features/cash/services/demo-cash-sessions";
import {
  buildFinancialMovements,
  financeDay,
  financialMovementsToCsv,
} from "../services/financial-rules";
import { AlertIcon, DownloadIcon, ReportIcon } from "@/shared/components/icons";
import {
  Button,
  DemoNote,
  LedgerField,
  LedgerSection,
  SignalStrip,
  StatusBadge,
} from "@/shared/components/ui";

function downloadCsv(content: string, filename: string) {
  const blob = new Blob([`\uFEFF${content}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function csvCell(value: string | number | null): string {
  const text = String(value ?? "").replace(/"/g, '""');
  return /[";\n]/.test(text) ? `"${text}"` : text;
}

export function ExportsCenter() {
  const { payments, corrections } = useLocalPayments();
  const expenses = useLocalExpenses();
  const cashSessions = useLocalCashSessions();
  const [feedback, setFeedback] = useState("");

  const allPayments = useMemo(() => [...payments, ...demoPayments], [payments]);
  const allExpenses = useMemo(() => [...expenses, ...demoExpenses()], [expenses]);
  const allSessions = useMemo(
    () => [...cashSessions, ...demoCashSessions],
    [cashSessions],
  );
  const movements = useMemo(
    () =>
      buildFinancialMovements({
        payments: allPayments,
        corrections,
        expenses: allExpenses,
        cashSessions: allSessions,
      }),
    [allPayments, corrections, allExpenses, allSessions],
  );

  function exportMovements() {
    downloadCsv(
      financialMovementsToCsv(movements),
      `restaumanager-mouvements-${financeDay()}.csv`,
    );
    setFeedback(`${movements.length} mouvements exportés en CSV local.`);
  }

  function exportExpenses() {
    downloadCsv(expensesToCsv(allExpenses), `restaumanager-depenses-${financeDay()}.csv`);
    setFeedback(`${allExpenses.length} dépenses exportées en CSV local.`);
  }

  function exportPayments() {
    const header = [
      "Date",
      "Commande",
      "Moyen",
      "Montant FCFA",
      "Statut",
      "Référence",
      "Prestataire",
      "Origine",
      "Référence paiement",
    ];
    const rows = allPayments.map((payment) =>
      [
        formatExpenseDay(payment.createdAt),
        payment.orderId,
        paymentMethodLabel(payment.method),
        payment.amountCents,
        payment.status,
        payment.reference,
        payment.provider ?? "",
        payment.id.startsWith("PAY-DEMO") ? "demo" : "local",
        payment.id,
      ]
        .map(csvCell)
        .join(";"),
    );
    downloadCsv(
      [header.join(";"), ...rows].join("\r\n"),
      `restaumanager-paiements-${financeDay()}.csv`,
    );
    setFeedback(`${allPayments.length} paiements exportés en CSV local.`);
  }

  return (
    <div className="space-y-10">
      <header className="grid gap-6 border-b-2 border-ink pb-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <p className="eyebrow text-brand page-reveal__item" style={{ animationDelay: "60ms" }}>Analyses · ANA-06</p>
          <h1 className="mt-2 max-w-3xl font-display text-4xl leading-[1.05] text-ink sm:text-5xl page-reveal__item" style={{ animationDelay: "130ms" }}>
            Sortir les chiffres sans les trahir.
          </h1>
          <p className="mt-4 max-w-2xl text-sm text-ink-soft page-reveal__item" style={{ animationDelay: "200ms" }}>
            Chaque export est fabriqué sur cet appareil, à partir des données de cet appareil et des
            exemples. Aucun fichier ne quitte cet appareil.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3 page-reveal__item" style={{ animationDelay: "260ms" }}>
            <DemoNote />
            <span className="text-xs text-ink-soft">
              Format CSV séparé par des points-virgules, lisible dans un tableur francophone.
            </span>
          </div>
        </div>
        <Link
          href="/rapports/financier"
          className="page-reveal__item inline-flex min-h-12 items-center gap-2 rounded-pill border border-ink px-5 text-sm font-semibold text-ink transition-colors hover:bg-inset"
          style={{ animationDelay: "300ms" }}
        >
          <ReportIcon className="h-5 w-5" />
          Rapport financier
        </Link>
      </header>

      {feedback ? (
        <p
          role="status"
          className="rounded-2xl bg-sage-pale px-4 py-3 text-sm font-semibold text-forest-strong"
        >
          {feedback}
        </p>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-3">
        <LedgerSection
          index="01"
          eyebrow="Registre"
          title="Mouvements financiers"
          description="Encaissements confirmés, corrections, dépenses et écarts de caisse."
        >
          <dl>
            <LedgerField label="Lignes" value={String(movements.length)} />
            <LedgerField label="Période" value="Tout l'historique de cet appareil" />
            <LedgerField label="Colonnes" value="10" detail="Date, type, sens, montant, statut…" />
          </dl>
          <Button
            type="button"
            className="mt-4"
            fullWidth
            onClick={exportMovements}
            disabled={movements.length === 0}
          >
            <DownloadIcon className="h-4 w-4" />
            Exporter les mouvements
          </Button>
        </LedgerSection>

        <LedgerSection
          index="02"
          eyebrow="Dépenses"
          title="Sorties enregistrées"
          description="Les lignes annulées restent présentes avec leur motif et leur statut."
        >
          <dl>
            <LedgerField label="Lignes" value={String(allExpenses.length)} />
            <LedgerField label="Annulées" value={String(allExpenses.filter((item) => item.status === "ANNULEE").length)} />
            <LedgerField label="Montants" value="F CFA entiers" detail="Aucune décimale exportée." />
          </dl>
          <Button
            type="button"
            variant="secondary"
            className="mt-4"
            fullWidth
            onClick={exportExpenses}
            disabled={allExpenses.length === 0}
          >
            <DownloadIcon className="h-4 w-4" />
            Exporter les dépenses
          </Button>
        </LedgerSection>

        <LedgerSection
          index="03"
          eyebrow="Paiements"
          title="Encaissements bruts"
          description="Chaque paiement garde son statut : en attente, confirmé ou remboursé."
        >
          <dl>
            <LedgerField label="Lignes" value={String(allPayments.length)} />
            <LedgerField
              label="En attente"
              value={String(
                allPayments.filter(
                  (payment) =>
                    payment.status === "EN_ATTENTE" || payment.status === "ECHOUEE",
                ).length,
              )}
            />
            <LedgerField label="Données de carte" value="Aucune" detail="Référence et prestataire seulement." />
          </dl>
          <Button
            type="button"
            variant="secondary"
            className="mt-4"
            fullWidth
            onClick={exportPayments}
            disabled={allPayments.length === 0}
          >
            <DownloadIcon className="h-4 w-4" />
            Exporter les paiements
          </Button>
        </LedgerSection>
      </div>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(18rem,0.8fr)]">
        <LedgerSection
          index="04"
          eyebrow="Limites"
          title="Ce qu'un export indicatif ne prouve pas"
          description="Un fichier téléchargé peut être modifié. Il ne vaut pas archive comptable."
        >
          <ul className="space-y-3 text-sm text-ink-soft">
            <li>Aucune signature, aucun scellement ni horodatage officiel.</li>
            <li>Les données d&apos;exemple sont mêlées aux lignes saisies ici, avec leur origine indiquée.</li>
            <li>Un export ne remplace pas le journal d&apos;audit ni les pièces justificatives.</li>
            <li>Les données personnelles doivent être limitées au strict nécessaire avant partage.</li>
          </ul>
          <div className="mt-5 flex flex-wrap gap-3">
            <StatusBadge tone="lavender">Généré sur cet appareil</StatusBadge>
            <StatusBadge tone="warning">Non certifié</StatusBadge>
          </div>
        </LedgerSection>

        <aside className="space-y-8">
          <SignalStrip label="Aucun envoi" tone="warning">
            <span className="inline-flex items-start gap-2">
              <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
              Le bouton crée un fichier local. Il ne transmet aucune
              donnée à un tiers.
            </span>
          </SignalStrip>

          <LedgerSection index="05" eyebrow="Hygiène" title="Avant de partager">
            <ol className="space-y-2 text-sm text-ink-soft">
              <li>1. Vérifier la période et l&apos;origine des lignes.</li>
              <li>2. Retirer les noms de clients inutiles.</li>
              <li>3. Ne jamais joindre de mot de passe, clé ou donnée de carte.</li>
              <li>4. Conserver le fichier dans un espace d&apos;équipe maîtrisé.</li>
            </ol>
          </LedgerSection>
        </aside>
      </div>
    </div>
  );
}
