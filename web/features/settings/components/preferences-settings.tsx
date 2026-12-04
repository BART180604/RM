"use client";

import { useState } from "react";
import { useLocalSettings } from "../hooks/use-local-settings";
import { SettingsFeedback } from "./settings-feedback";
import { SettingsPageHeader } from "./settings-page-header";
import { saveSettingsSection } from "../services/local-settings";
import {
  activeModuleCount,
  modeLabels,
  moduleLabels,
  toggleModule,
} from "../services/settings-rules";
import type { ModuleKey, PreferencesSettings, SettingsMode } from "../types/settings.types";
import { recordActivity } from "@/shared/utils/local-activity";
import { AlertIcon, CalendarIcon, CheckIcon } from "@/shared/components/icons";
import {
  Button,
  LedgerField,
  LedgerSection,
  SignalStrip,
} from "@/shared/components/ui";

const modeDescriptions: Record<SettingsMode, string> = {
  INDEPENDANT:
    "Une seule personne utilise le compte. Les écrans restent les mêmes, sans matrice de rôles à valider.",
  EQUIPE:
    "Plusieurs personnes interviennent. Les actions sensibles dépendent de rôles vérifiés par le backend.",
};

const modules = Object.keys(moduleLabels) as ModuleKey[];

export function OperationalPreferences() {
  const settings = useLocalSettings();
  const [draft, setDraft] = useState<PreferencesSettings>({
    ...settings.preferences,
    activeModules: [...settings.preferences.activeModules],
  });
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  function updateModule(module: ModuleKey) {
    setDraft((current) => toggleModule(current, module));
  }

  function save() {
    setError("");
    setFeedback("");
    if (draft.activeModules.length === 0) {
      setError("Laissez au moins un module actif pour que l'équipe retrouve un écran de travail.");
      return;
    }
    if (draft.tableService && !draft.activeModules.includes("reservations")) {
      setError("Le service de salle suppose le module Réservations. Activez-le ou désactivez la salle.");
      return;
    }
    saveSettingsSection("preferences", {
      ...draft,
      updatedAt: new Date().toISOString(),
    });
    recordActivity({
      actor: settings.profile.fullName || "Propriétaire",
      action: "Préférences opérationnelles mises à jour",
      targetType: "PARAMETRE",
      targetId: "preferences",
      detail: `${modeLabels[draft.mode]} · ${activeModuleCount(draft)} modules actifs.`,
    });
    setFeedback("Préférences enregistrées sur cet appareil.");
  }

  return (
    <div className="space-y-10">
      <SettingsPageHeader
        code="SET-03"
        title="Activer seulement ce qui se passe vraiment."
        description="Une activité de livraison n'a pas besoin d'un plan de salle. Un service de salle n'a pas besoin d'imposer des livraisons. Ces choix restent descriptifs dans l'aperçu."
      />

      <SettingsFeedback error={error} feedback={feedback} />

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(18rem,0.8fr)]">
        <div className="space-y-10">
          <LedgerSection
            index="01"
            eyebrow="Organisation"
            title="Mode indépendant ou équipe"
            description="Le mode ne crée pas de compte : il décrit l'organisation réelle et prépare les règles de rôle."
          >
            <div className="grid gap-3 sm:grid-cols-2">
              {(Object.keys(modeLabels) as SettingsMode[]).map((mode) => {
                const active = draft.mode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setDraft((current) => ({ ...current, mode }))}
                    aria-pressed={active}
                    className={`flex min-h-24 flex-col items-start gap-2 rounded-card border p-4 text-left transition-colors ${
                      active
                        ? "border-brand bg-brand-tint/60"
                        : "border-border bg-surface hover:bg-inset"
                    }`}
                  >
                    <span className="flex items-center gap-2 font-display text-xl text-ink">
                      {active ? <CheckIcon className="h-5 w-5 text-brand" /> : null}
                      {modeLabels[mode]}
                    </span>
                    <span className="text-sm text-ink-soft">{modeDescriptions[mode]}</span>
                  </button>
                );
              })}
            </div>
          </LedgerSection>

          <LedgerSection
            index="02"
            eyebrow="Modules"
            title="Les écrans utiles au service"
            description="Décocher un module ne le supprime pas et ne masque pas encore la navigation dans cet aperçu : l'API et le shell appliqueront ce choix."
          >
            <div className="grid gap-3 sm:grid-cols-2">
              {modules.map((module) => {
                const active = draft.activeModules.includes(module);
                return (
                  <label
                    key={module}
                    className={`flex min-h-16 cursor-pointer items-center gap-3 rounded-card border px-4 transition-colors ${
                      active ? "border-forest bg-sage-pale/50" : "border-border bg-surface"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={() => updateModule(module)}
                      className="h-5 w-5 accent-[var(--forest)]"
                    />
                    <span>
                      <span className="block text-sm font-semibold text-ink">
                        {moduleLabels[module]}
                      </span>
                      {module === "reservations" ? (
                        <span className="mt-0.5 block text-xs text-ink-soft">
                          Facultatif · jamais imposé aux activités sans salle.
                        </span>
                      ) : null}
                    </span>
                  </label>
                );
              })}
            </div>
          </LedgerSection>

          <LedgerSection
            index="03"
            eyebrow="Confort"
            title="Deux choix qui changent l'accueil"
          >
            <div className="space-y-3">
              <label className="flex min-h-16 items-start gap-3 rounded-card border border-border bg-surface px-4 py-3">
                <input
                  type="checkbox"
                  checked={draft.tableService}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, tableService: event.target.checked }))
                  }
                  className="mt-1 h-5 w-5 accent-[var(--forest)]"
                />
                <span>
                  <span className="block text-sm font-semibold text-ink">Service de salle</span>
                  <span className="mt-1 block text-xs text-ink-soft">
                    Ouvre l&apos;usage des tables et des réservations. L&apos;attribution reste
                    toujours manuelle.
                  </span>
                </span>
              </label>
              <label className="flex min-h-16 items-start gap-3 rounded-card border border-border bg-surface px-4 py-3">
                <input
                  type="checkbox"
                  checked={draft.digitalMenu}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, digitalMenu: event.target.checked }))
                  }
                  className="mt-1 h-5 w-5 accent-[var(--forest)]"
                />
                <span>
                  <span className="block text-sm font-semibold text-ink">Menu numérique</span>
                  <span className="mt-1 block text-xs text-ink-soft">
                    Intention seulement : aucune page publique n&apos;est publiée dans cet aperçu.
                  </span>
                </span>
              </label>
            </div>
          </LedgerSection>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-ink pt-5">
            <p className="text-xs text-ink-soft">
              Un module désactivé ne supprime aucune donnée déjà enregistrée.
            </p>
            <Button type="button" onClick={save}>
              Enregistrer les préférences
            </Button>
          </div>
        </div>

        <aside className="space-y-8">
          <LedgerSection index="04" eyebrow="Résumé" title="Configuration décrite">
            <dl>
              <LedgerField label="Mode" value={modeLabels[draft.mode]} />
              <LedgerField
                label="Modules actifs"
                value={`${activeModuleCount(draft)} sur ${modules.length}`}
              />
              <LedgerField
                label="Service de salle"
                value={draft.tableService ? "Activé" : "Désactivé"}
              />
              <LedgerField
                label="Menu numérique"
                value={draft.digitalMenu ? "Souhaité" : "Non retenu"}
              />
            </dl>
          </LedgerSection>

          <SignalStrip label="Salle facultative" tone="neutral">
            <span className="inline-flex items-start gap-2">
              <CalendarIcon className="mt-0.5 h-4 w-4 shrink-0" />
              Une activité de livraison ou à emporter peut ignorer totalement les réservations et le
              plan de salle.
            </span>
          </SignalStrip>

          <div className="flex gap-3 border-l-4 border-l-warning bg-warning-surface px-4 py-3">
            <AlertIcon className="mt-0.5 h-5 w-5 text-warning-ink" />
            <p className="text-sm text-ink">
              Le mode équipe n&apos;ouvre aucun droit supplémentaire. Les permissions seront lues
              depuis la session serveur, jamais depuis ce formulaire.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
