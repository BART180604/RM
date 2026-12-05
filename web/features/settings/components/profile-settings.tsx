"use client";

import { useState, type FormEvent } from "react";
import { useLocalSettings } from "../hooks/use-local-settings";
import { SettingsFeedback } from "./settings-feedback";
import { SettingsPageHeader } from "./settings-page-header";
import { saveSettingsSection } from "../services/local-settings";
import {
  hasErrors,
  normalizePhone,
  phoneError,
  validateProfileDraft,
} from "../services/settings-rules";
import type { ProfileDraft, SettingsErrors } from "../types/settings.types";
import { recordActivity } from "@/shared/utils/local-activity";
import { KeyIcon } from "@/shared/components/icons";
import {
  Button,
  LedgerField,
  LedgerSection,
  SelectField,
  SignalStrip,
  TextField,
} from "@/shared/components/ui";

const roleOptions = [
  { value: "Propriétaire", label: "Propriétaire" },
  { value: "Gestionnaire", label: "Gestionnaire" },
  { value: "Caissier", label: "Caissier" },
  { value: "Cuisinier", label: "Cuisinier" },
  { value: "Livreur", label: "Livreur" },
];

export function ProfileSettings() {
  const settings = useLocalSettings();
  const [draft, setDraft] = useState<ProfileDraft>({
    fullName: settings.profile.fullName,
    phone: settings.profile.phone,
    email: settings.profile.email,
    role: settings.profile.role,
  });
  const [errors, setErrors] = useState<SettingsErrors>({});
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  function update(field: keyof ProfileDraft, value: string) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setFeedback("");
    setErrors({});
    const validation = validateProfileDraft(draft);
    if (hasErrors(validation)) {
      setErrors(validation);
      setError("Corrigez les champs signalés avant d'enregistrer.");
      return;
    }
    const phone = normalizePhone(draft.phone);
    const email = draft.email.trim().toLocaleLowerCase("fr-FR");
    saveSettingsSection("profile", {
      fullName: draft.fullName.trim(),
      phone,
      email,
      role: draft.role,
      updatedAt: new Date().toISOString(),
    });
    recordActivity({
      actor: draft.fullName.trim(),
      action: "Profil utilisateur mis à jour",
      targetType: "PARAMETRE",
      targetId: "profil",
      detail: "Nom, téléphone et e-mail modifiés ici.",
    });
    setFeedback("Profil enregistré sur cet appareil. Aucun changement de rôle n'est appliqué par la version en ligne.");
  }

  const phoneHint = phoneError(draft.phone, false);

  return (
    <div className="space-y-10">
      <SettingsPageHeader
        code="SET-01"
        title="Un profil lisible, pas une identité inventée."
        description="Le nom et les coordonnées servent aux documents et aux échanges du service. Le rôle affiché ici ne donne aucun droit tant que la version en ligne ne l'a pas confirmé."
      />

      <SettingsFeedback error={error} feedback={feedback} />

      <form onSubmit={submit} className="grid gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(18rem,0.8fr)]">
        <div className="space-y-10">
          <LedgerSection index="01" eyebrow="Identité" title="Qui utilise ce compte">
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                id="profile-name"
                label="Nom complet"
                value={draft.fullName}
                onChange={(event) => update("fullName", event.target.value)}
                placeholder="Nom et prénom"
                error={errors.fullName}
                autoComplete="name"
                required
              />
              <SelectField
                id="profile-role"
                label="Rôle affiché"
                value={draft.role}
                onChange={(event) => update("role", event.target.value)}
                options={roleOptions}
                error={errors.role}
                hint="Sera vérifié dans la version en ligne à chaque action."
              />
              <TextField
                id="profile-phone"
                label="Téléphone"
                type="tel"
                inputMode="tel"
                value={draft.phone}
                onChange={(event) => update("phone", event.target.value)}
                placeholder="97 12 34 56"
                hint={phoneHint ?? "Numéro à 8 chiffres, préfixe +229 accepté."}
                error={errors.phone}
                autoComplete="tel"
                required
              />
              <TextField
                id="profile-email"
                label="E-mail"
                type="email"
                inputMode="email"
                value={draft.email}
                onChange={(event) => update("email", event.target.value)}
                placeholder="nom@exemple.bj"
                error={errors.email}
                autoComplete="email"
                required
              />
            </div>
          </LedgerSection>

          <LedgerSection
            index="02"
            eyebrow="Mot de passe"
            title="Aucun mot de passe stocké sur cet appareil"
            description="La modification, la réinitialisation et la vérification d'adresse appartiendront à la version en ligne."
          >
            <div className="flex flex-col gap-4 border border-dashed border-border bg-surface/70 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex gap-3">
                <KeyIcon className="mt-0.5 h-5 w-5 text-forest" />
                <div>
                  <p className="font-semibold text-ink">Mot de passe non modifiable ici</p>
                  <p className="mt-1 text-sm text-ink-soft">
                    Aucun champ de mot de passe n&apos;est affiché pour éviter de faire croire à
                    une sécurité sur cet appareil.
                  </p>
                </div>
              </div>
              <span className="text-xs font-semibold uppercase tracking-micro text-ink-soft">
                Différé · AUTH-02/03
              </span>
            </div>
          </LedgerSection>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-ink pt-5">
            <p className="text-xs text-ink-soft">
              L&apos;e-mail et le téléphone sont des données personnelles : ne collecter que le
              nécessaire.
            </p>
            <Button type="submit">Enregistrer le profil</Button>
          </div>
        </div>

        <aside className="space-y-8">
          <LedgerSection index="03" eyebrow="État actuel" title="Ce qui est retenu">
            <dl>
              <LedgerField label="Nom" value={settings.profile.fullName || "Non renseigné"} />
              <LedgerField label="Téléphone" value={settings.profile.phone || "Non renseigné"} />
              <LedgerField label="E-mail" value={settings.profile.email || "Non renseigné"} />
              <LedgerField label="Rôle affiché" value={settings.profile.role} />
            </dl>
          </LedgerSection>

          <SignalStrip label="Droits réels" tone="warning">
            Le rôle affiché n&apos;accorde aucun accès. Les permissions sont contrôlées par la version en ligne
            pour chaque lecture et chaque écriture.
          </SignalStrip>
        </aside>
      </form>
    </div>
  );
}
