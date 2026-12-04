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
    if (!window.confirm(`Révoquer la session « ${device} » ?`)) {
      return;
    }
    recordActivity({
      actor: settings.profile.fullName || "Propriétaire",
      action: "Révocation de session demandée",
      targetType: "PARAMETRE",
      targetId: "securite",
      detail: `${device} · aucune révocation serveur dans cet aperçu.`,
    });
    setError(
      "La révocation n'est pas appliquée : aucune session serveur n'existe dans cet aperçu. La demande est seulement notée dans le journal local.",
    );
  }

  return (
    <div className="space-y-10">
      <SettingsPageHeader
        code="SET-07"
        title="Voir les sessions ne suffit pas à les fermer."
        description="Cet écran décrit les sessions connues et l'état de la sécurité. Aucune déconnexion, aucun jeton et aucune activation MFA ne sont simulés ici."
      />

      <SettingsFeedback error={error} feedback={feedback} />

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(18rem,0.8fr)]">
        <div className="space-y-10">
          <LedgerSection
            index="01"
            eyebrow="Sessions"
            title="Appareils connus"
            description="La session courante reste identifiée. Les autres lignes sont des exemples fictifs."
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
                      {session.current ? <StatusBadge tone="success">Session courante</StatusBadge> : null}
                      {session.mode === "demo" ? <StatusBadge tone="lavender">Exemple</StatusBadge> : null}
                    </p>
                    <p className="mt-1 text-xs text-ink-soft">
                      {session.location} · vue {formatLastSeen(session.lastSeenAt)}
                    </p>
                  </div>
                  {session.current ? (
                    <span className="text-xs font-semibold text-forest">Ne pas révoquer</span>
                  ) : (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => requestRevoke(session.device)}
                    >
                      Révoquer
                    </Button>
                  )}
                </article>
              ))}
            </div>
          </LedgerSection>

          <LedgerSection
            index="02"
            eyebrow="Mot de passe"
            title="Pas de formulaire local de mot de passe"
            description="Un mot de passe ne se gère pas dans un aperçu sans serveur : le hachage, la rotation de jeton et la révocation appartiennent à l'API."
          >
            <div className="flex flex-col gap-4 border border-dashed border-border bg-surface/70 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex gap-3">
                <KeyIcon className="mt-0.5 h-5 w-5 text-forest" />
                <div>
                  <p className="font-semibold text-ink">Modification différée</p>
                  <p className="mt-1 text-sm text-ink-soft">
                    AUTH-02 (mot de passe oublié) et AUTH-03 (nouveau mot de passe) seront branchés
                    au serveur, avec jeton à usage unique et expiration.
                  </p>
                </div>
              </div>
              <StatusBadge tone="neutral">Aucun champ affiché</StatusBadge>
            </div>
          </LedgerSection>

          <LedgerSection
            index="03"
            eyebrow="MFA"
            title="Recommandé pour le propriétaire et l'administrateur"
            description="Le second facteur réduit le risque de reprise de compte, sans remplacer les contrôles d'accès."
          >
            <dl>
              <LedgerField
                label="État dans cet aperçu"
                value="Non activé"
                detail="Aucun secret TOTP ni numéro de secours n'est stocké côté navigateur."
              />
              <LedgerField
                label="Cible"
                value="Propriétaire · Administrateur"
                detail="Recommandation à valider avec le restaurant pilote."
              />
              <LedgerField
                label="Réinitialisation"
                value="Assistée"
                detail="Procédure et preuve d'identité à définir côté serveur."
              />
            </dl>
          </LedgerSection>
        </div>

        <aside className="space-y-8">
          <SignalStrip label="Backend autoritaire" tone="warning">
            <span className="inline-flex items-start gap-2">
              <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
              Masquer un bouton ne protège rien. Chaque requête devra vérifier le jeton, le tenant,
              l&apos;établissement, la ressource et l&apos;action.
            </span>
          </SignalStrip>

          <LedgerSection index="04" eyebrow="Hygiène" title="Règles déjà connues">
            <ul className="space-y-3 text-sm text-ink-soft">
              {[
                "HTTPS obligatoire en production.",
                "Secrets hors dépôt, jamais dans NEXT_PUBLIC_*.",
                "Jetons de refresh en rotation et sessions révocables.",
                "Mots de passe hachés avec Argon2id ou bcrypt paramétré.",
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
              Le bouton « Révoquer » n&apos;envoie rien. Il consigne une demande locale pour rendre
              visible ce qui manque, sans faire croire à une déconnexion réelle.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
