"use client";

import { useMemo, useState } from "react";
import { useLocalActivity } from "@/shared/hooks/use-local-activity";
import { demoActivity, type ActivityEntry } from "@/shared/utils/local-activity";
import { SettingsPageHeader } from "./settings-page-header";
import { ReportIcon } from "@/shared/components/icons";
import {
  DemoNote,
  EmptyState,
  LedgerSection,
  SignalStrip,
  StatusBadge,
  TextField,
} from "@/shared/components/ui";

type Filter = "TOUT" | ActivityEntry["targetType"];

const filters: { value: Filter; label: string }[] = [
  { value: "TOUT", label: "Tout" },
  { value: "RESERVATION", label: "Réservations" },
  { value: "PAIEMENT", label: "Paiements et caisse" },
  { value: "DEPENSE", label: "Dépenses" },
  { value: "PARAMETRE", label: "Paramètres" },
  { value: "EQUIPE", label: "Équipe" },
  { value: "MENU", label: "Menu" },
  { value: "CATALOGUE", label: "Catégories" },
];

const targetLabels: Record<ActivityEntry["targetType"], string> = {
  RESERVATION: "Réservation",
  PAIEMENT: "Paiement / caisse",
  DEPENSE: "Dépense",
  PARAMETRE: "Paramètre",
  EQUIPE: "Équipe",
  MENU: "Plat",
  CATALOGUE: "Catégorie",
};

function formatActivityDate(value: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Africa/Porto-Novo",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function ActivityJournal() {
  const local = useLocalActivity();
  const [filter, setFilter] = useState<Filter>("TOUT");
  const [query, setQuery] = useState("");

  const demo = useMemo(() => demoActivity(), []);
  const entries = useMemo(
    () =>
      [...local, ...demo]
        .filter((entry) => filter === "TOUT" || entry.targetType === filter)
        .filter((entry) => {
          const haystack = `${entry.actor} ${entry.action} ${entry.detail} ${entry.targetId}`.toLocaleLowerCase("fr-FR");
          return haystack.includes(query.trim().toLocaleLowerCase("fr-FR"));
        })
        .sort((left, right) => right.at.localeCompare(left.at)),
    [local, demo, filter, query],
  );

  return (
    <div className="space-y-10">
      <SettingsPageHeader
        code="SET-08"
        title="Une trace lisible vaut mieux qu'un écran rassurant."
        description="Les actions sensibles enregistrées sur cet appareil restent lisibles avec auteur, cible et détail. Une entrée ne se supprime pas : elle peut seulement être corrigée par une nouvelle action tracée."
      />

      <div className="flex flex-wrap items-center gap-3">
        <DemoNote />
        <span className="text-xs text-ink-soft">
          Les lignes « Exemple » sont illustratives. Les lignes saisies ici proviennent de cet appareil.
        </span>
      </div>

      <div className="grid gap-6 border-y border-border py-5 sm:grid-cols-[minmax(0,1fr)_minmax(14rem,0.6fr)]">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrer par domaine">
          {filters.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setFilter(item.value)}
              aria-pressed={filter === item.value}
              className={`min-h-11 rounded-pill px-4 text-sm font-semibold transition-colors ${
                filter === item.value
                  ? "bg-forest text-white"
                  : "border border-border bg-surface text-ink-soft hover:bg-inset"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <TextField
          id="activity-search"
          label="Rechercher"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Auteur, action, cible…"
        />
      </div>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(18rem,0.8fr)]">
        <LedgerSection
          index="01"
          eyebrow="Registre"
          title={`${entries.length} entrée${entries.length > 1 ? "s" : ""}`}
          description="Ordre chronologique inverse, du plus récent au plus ancien."
        >
          {entries.length === 0 ? (
            <EmptyState
              icon={<ReportIcon className="h-8 w-8" />}
              title="Aucune entrée pour ce filtre"
              description="Le journal reste vide tant qu'aucune action n'est enregistrée sur cet appareil."
            />
          ) : (
            <ol className="space-y-4">
              {entries.map((entry) => (
                <li key={`${entry.origin}-${entry.id}`} className="border-l-2 border-border pl-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-ink">{entry.action}</p>
                    <StatusBadge tone={entry.origin === "demo" ? "lavender" : "sage"}>
                      {entry.origin === "demo" ? "Exemple" : "Local"}
                    </StatusBadge>
                    <StatusBadge tone="neutral">{targetLabels[entry.targetType]}</StatusBadge>
                  </div>
                  <p className="mt-1 text-sm text-ink-soft">{entry.detail}</p>
                  <p className="mt-1 text-xs text-ink-soft">
                    {entry.actor} · {formatActivityDate(entry.at)} · cible {entry.targetId}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </LedgerSection>

        <aside className="space-y-8">
          <LedgerSection index="02" eyebrow="Conservation" title="Ce qui est conservé">
            <ul className="space-y-3 text-sm text-ink-soft">
              <li>Auteur de l&apos;action, date et heure, cible et détail.</li>
              <li>Motif obligatoire pour une annulation ou une absence.</li>
              <li>Aucun écrasement d&apos;une ligne antérieure.</li>
              <li>Aucune donnée de carte ni secret dans le détail.</li>
            </ul>
          </LedgerSection>

          <SignalStrip label="Journal conservé sur cet appareil" tone="warning">
            Ce registre ne remplace pas le journal d&apos;audit officiel. La version en ligne devra écrire les
            actions sensibles dans un registre durable, avec une séparation par restaurant.
          </SignalStrip>

          <div className="border-l-4 border-l-forest bg-surface px-4 py-3">
            <p className="eyebrow text-ink-soft">Purge</p>
            <p className="mt-1 text-sm text-ink">
              Aucune purge n&apos;est proposée ici. La durée de conservation sera fixée avec le
              restaurant et documentée.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
