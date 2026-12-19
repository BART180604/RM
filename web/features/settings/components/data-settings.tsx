"use client";

import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import {
  clearLocalData,
  exportLocalData,
  snapshotLocalData,
  subscribeLocalData,
  type LocalDataSnapshot,
} from "@/shared/utils/local-data";
import { SettingsPageHeader } from "./settings-page-header";
import { DownloadIcon, SyncIcon } from "@/shared/components/icons";
import {
  Button,
  LedgerSection,
  StatusBadge,
  TextField,
} from "@/shared/components/ui";
import { HoldConfirmButton } from "@/shared/components/ui/hold-confirm-button";

const legalLinks = [
  { href: "/confidentialite", label: "Politique de confidentialité" },
  { href: "/cookies", label: "Politique cookies et stockage" },
  { href: "/conditions-generales", label: "Conditions générales" },
  { href: "/retractation", label: "Droit de rétractation" },
  { href: "/mentions-legales", label: "Mentions légales" },
];

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  return `${Math.round(bytes / 102.4) / 10} Ko`;
}

function downloadJson(content: string) {
  const blob = new Blob([content], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `restaumanager-donnees-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function snapshotString(): string {
  return JSON.stringify(snapshotLocalData());
}

export function DataSettings() {
  const router = useRouter();
  const rawSnapshot = useSyncExternalStore(subscribeLocalData, snapshotString, () => "");
  const snapshot: LocalDataSnapshot[] | null = rawSnapshot
    ? (JSON.parse(rawSnapshot) as LocalDataSnapshot[])
    : null;
  const [confirmText, setConfirmText] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isWorking, setIsWorking] = useState(false);

  const present = snapshot?.filter((entry) => entry.present) ?? [];
  const totalSize = present.reduce((total, entry) => total + entry.sizeBytes, 0);
  const canDelete = confirmText.trim().toUpperCase() === "SUPPRIMER";

  async function exportData() {
    setError("");
    setIsWorking(true);
    try {
      downloadJson(await exportLocalData());
      setMessage("Une copie JSON vient d'être téléchargée. Vérifiez qu'elle est bien sur cet appareil.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "L'export des données a échoué.");
    } finally {
      setIsWorking(false);
    }
  }

  async function deleteData() {
    if (!canDelete) return;
    setError("");
    setIsWorking(true);
    try {
      await clearLocalData();
      setMessage("Données locales supprimées. L'application repart d'un état propre.");
      router.push("/");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Les données locales n'ont pas pu être effacées.");
    } finally {
      setIsWorking(false);
    }
  }

  return (
    <div className="space-y-10">
      <SettingsPageHeader
        title="Vos données restent les vôtres."
        description="Tout ce que vous saisissez est conservé dans le stockage local de ce navigateur, jamais sur un serveur. Vous pouvez en garder une copie ou tout effacer, sans demander la permission."
      />

      <div className="flex flex-wrap items-center gap-3">
        <StatusBadge tone="sage">Aucun envoi vers un serveur</StatusBadge>
        <StatusBadge tone="neutral">Aucun traceur publicitaire</StatusBadge>
        <span className="text-xs text-ink-soft">
          {present.length} espace{present.length > 1 ? "s" : ""} de stockage actif
          {present.length > 1 ? "s" : ""}
          {present.length > 0 ? ` · ${formatSize(totalSize)} au total` : ""}.
        </span>
      </div>

      <LedgerSection
        eyebrow="Inventaire"
        title="Ce qui est conservé sur cet appareil"
        description="Chaque espace correspond à un domaine de l'application. Les clefs techniques changent de version en version ; le contenu reste lisible dans l'export."
      >
        <ul className="divide-y divide-border/70">
          {(snapshot ?? []).map((entry) => (
            <li key={entry.store.key} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3">
              <div className="min-w-0">
                <p className="font-semibold text-ink">{entry.store.label}</p>
                <p className="mt-0.5 text-sm text-ink-soft">{entry.store.purpose}</p>
              </div>
              <div className="flex items-center gap-3">
                {entry.store.personal ? <StatusBadge tone="warning">Donnée personnelle</StatusBadge> : null}
                <StatusBadge tone={entry.present ? "success" : "neutral"}>
                  {entry.present ? formatSize(entry.sizeBytes) : "Vide"}
                </StatusBadge>
              </div>
            </li>
          ))}
        </ul>
        {snapshot === null ? <p className="py-3 text-sm text-ink-soft">Lecture du stockage…</p> : null}
      </LedgerSection>

      <LedgerSection
        eyebrow="Portabilité"
        title="En garder une copie"
        description="L'export produit un fichier JSON avec la date, les données et les photos locales des plats. Aucune donnée n'est modifiée."
      >
        <div className="flex flex-wrap items-center gap-4">
          <Button type="button" onClick={exportData} disabled={present.length === 0 || isWorking}>
            <DownloadIcon className="h-5 w-5" />
            {isWorking ? "Opération en cours…" : "Exporter mes données"}
          </Button>
          <span className="text-sm text-ink-soft">
            {present.length === 0
              ? "Rien à exporter pour l'instant."
              : "Le fichier est téléchargé sur cet appareil uniquement."}
          </span>
        </div>
      </LedgerSection>

      <LedgerSection
        eyebrow="Effacement"
        title="Tout supprimer"
        description="Cette action efface les données locales et les photos de l'application sur cet appareil. Elle est définitive : exportez d'abord une copie si vous en avez besoin."
      >
        <div className="rounded-card border border-danger/40 bg-danger-surface/60 p-4 sm:p-5">
          <p className="text-sm font-semibold text-danger-ink">
            Écrivez SUPPRIMER pour confirmer. Rien n&apos;est envoyé, rien n&apos;est conservé ailleurs.
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,14rem)_auto] sm:items-end">
            <TextField
              id="data-delete-confirmation"
              label="Confirmation"
              value={confirmText}
              onChange={(event) => setConfirmText(event.target.value)}
              placeholder="SUPPRIMER"
              autoComplete="off"
            />
            <HoldConfirmButton
              onConfirm={deleteData}
              disabled={!canDelete || isWorking}
              holdDuration={900}
              aria-describedby="data-delete-hold-hint"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-pill border border-brand/30 bg-brand px-5 shadow-soft text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-55"
            >
              <SyncIcon className="h-5 w-5" />
              {isWorking ? "Effacement…" : "Maintenir pour effacer"}
            </HoldConfirmButton>
            <p id="data-delete-hold-hint" className="text-xs font-semibold text-danger-ink sm:col-start-2">
              Maintenez le bouton environ une seconde. Relâcher avant la fin annule l&apos;effacement.
            </p>
          </div>
        </div>
        {error ? (
          <p role="alert" className="mt-3 rounded-2xl bg-danger-surface px-4 py-3 text-sm font-semibold text-danger-ink">
            {error}
          </p>
        ) : null}
        {message ? (
          <p role="status" className="mt-3 rounded-2xl bg-sage-pale px-4 py-3 text-sm font-semibold text-forest-strong-text">
            {message}
          </p>
        ) : null}
      </LedgerSection>

      <LedgerSection
        eyebrow="En savoir plus"
        title="Les textes de référence"
        description="Ces documents expliquent ce qui est conservé, pourquoi, et comment exercer vos droits."
      >
        <ul className="grid gap-2 sm:grid-cols-2">
          {legalLinks.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                className="inline-flex min-h-11 items-center border-b border-border text-sm font-semibold text-forest-text transition-colors hover:text-brand"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </LedgerSection>
    </div>
  );
}
