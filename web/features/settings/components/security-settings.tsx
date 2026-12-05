"use client";

import { useMemo, useState } from "react";
import { useLocalSettings } from "../hooks/use-local-settings";
import { SettingsPageHeader } from "./settings-page-header";
import { SettingsFeedback } from "./settings-feedback";
import { demoSessions } from "../services/settings-rules";
import { recordActivity } from "@/shared/utils/local-activity";
import { AlertIcon, CheckIcon, KeyIcon, SyncIcon } from "@/shared/components/icons";
import {
  Button,
  LedgerField,
  LedgerSection,
  SignalStrip,
  StatusBadge,
} from "@/shared/components/ui";

function formatLastSeen(value: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Africa/Porto-Novo",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function SecuritySettings() {
  const settings = useLocalSettings();
  const sessions = useMemo(() => demoSessions(), []);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  function requestRevoke(device: string) {
    setError("");
    setFeedback("");
    if (!window.confirm(`Déconnecter l&apos;appareil « ${device} » ?`)) {
      return;
    }
    recordActivity({
      actor: settings.profile.fullName || "Propriétaire",
      action: "Déconnexion à distance demandée",
      targetType: "PARAMETRE",
      targetId: "securite",
      detail: `${device} · aucune déconnexion à distance n'a été effectuée.`,
    });
    setError(
      "Aucune session sécurisée n'est disponible pour effectuer cette déconnexion. La demande est inscrite dans le journal de cet appareil.",
    );
  }

  return (
    <div className="space-y-10">
      <SettingsPageHeader
        code="SET-07"
        title="Voir les sessions ne suffit pas à les fermer."
        description="Consultez les appareils connus et les repères de sécurité. Aucune déconnexion, aucun renouvellement ni double vérification n'est effectué depuis cet écran."
      />

      <SettingsFeedback error={error} feedback={feedback} />

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(18rem,0.8fr)]">
        <div className="space-y-10">
          <LedgerSection
            index="01"
            eyebrow="Sessions"
            title="Appareils connus"
            description="La session courante reste identifiée. Les autres lignes sont des exemples."
          >
            <div className="space-y-3">
              {sessions.map((session) => (
                <article
                  key={session.id}
                  className={`flex flex-col gap-3 rounded-card border p-4 sm:flex-row sm:items-center sm:justify-between ${
                    session.current ? "border-forest bg-sage-pale/40" : "border-border bg-surface"
                  }`}
                >
                  <div>
                    <p className="flex flex-wrap items-center gap-2 font-semibold text-ink">
                      {session.device}
                      {session.current ? <StatusBadge tone="success">Cet appareil</StatusBadge> : null}
                      {session.mode === "demo" ? <StatusBadge tone="lavender">Exemple</StatusBadge> : null}
                    </p>
                    <p className="mt-1 text-xs text-ink-soft">
                      {session.location} · vue {formatLastSeen(session.lastSeenAt)}
                    </p>
                  </div>
                  {session.current ? (
                    <span className="text-xs font-semibold text-forest">À garder</span>
                  ) : (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => requestRevoke(session.device)}
                    >
                      Déconnecter
                    </Button>
                  )}
                </article>
              ))}
            </div>
          </LedgerSection>

          <LedgerSection
            index="02"
            eyebrow="Mot de passe"
            title="Gestion du mot de passe"
            description="Le mot de passe, son renouvellement et la déconnexion à distance se gèrent depuis le service d'authentification."
          >
            <div className="flex flex-col gap-4 border border-dashed border-border bg-surface/70 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex gap-3">
                <KeyIcon className="mt-0.5 h-5 w-5 text-forest" />
                <div>
                  <p className="font-semibold text-ink">Modification différée</p>
                  <p className="mt-1 text-sm text-ink-soft">
                    Le mot de passe oublié et le changement de mot de passe seront branchés avec un lien à usage unique et une expiration.
                  </p>
                </div>
              </div>
              <StatusBadge tone="neutral">Aucun champ affiché</StatusBadge>
            </div>
          </LedgerSection>

          <LedgerSection
            index="03"
            eyebrow="Double vérification"
            title="Recommandé pour le propriétaire et l'administrateur"
            description="Le second facteur réduit le risque de reprise de compte, sans remplacer les contrôles d'accès."
          >
            <dl>
              <LedgerField
                label="État actuel"
                value="Non activé"
                detail="Aucun code de secours ni numéro de secours n'est stocké sur cet appareil."
              />
              <LedgerField
                label="Cible"
                value="Propriétaire · Administrateur"
                detail="Recommandation à confirmer avec le restaurant."
              />
              <LedgerField
                label="Réinitialisation"
                value="Assistée"
                detail="Procédure et preuve d'identité à définir dans la version en ligne."
              />
            </dl>
          </LedgerSection>
        </div>

        <aside className="space-y-8">
          <SignalStrip label="Contrôle des accès" tone="warning">
            <span className="inline-flex items-start gap-2">
              <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
              Masquer un bouton ne protège rien. Chaque action devra vérifier la connexion, le restaurant,
              l&apos;établissement, la ressource et l&apos;action.
            </span>
          </SignalStrip>

          <LedgerSection index="04" eyebrow="Hygiène" title="Règles déjà connues">
            <ul className="space-y-3 text-sm text-ink-soft">
              {[
                "Connexion chiffrée obligatoire.",
                "Aucun secret dans le code, les journaux ou les liens publics.",
                "Connexions renouvelées et révocables à distance.",
                "Mots de passe protégés par un algorithme reconnu.",
                "Journal d'audit sur rôles, prix, paiements et remboursements.",
              ].map((rule) => (
                <li key={rule} className="flex gap-2">
                  <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                  {rule}
                </li>
              ))}
            </ul>
          </LedgerSection>

          <div className="flex gap-3 border-l-4 border-l-warning bg-warning-surface px-4 py-3">
            <SyncIcon className="mt-0.5 h-5 w-5 text-warning-ink" />
            <p className="text-sm text-ink">
              Le bouton « Déconnecter » n&apos;envoie rien. Il consigne une demande dans le journal pour rendre
              visible ce qui manque, sans faire croire à une déconnexion réelle.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
