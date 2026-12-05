"use client";

import { useState, type FormEvent } from "react";
import { useLocalSettings } from "../hooks/use-local-settings";
import { SettingsFeedback } from "./settings-feedback";
import { SettingsPageHeader } from "./settings-page-header";
import { saveSettingsSection } from "../services/local-settings";
import {
  formatOpeningHours,
  hasErrors,
  normalizePhone,
  validateRestaurantDraft,
} from "../services/settings-rules";
import type { OpeningHours, RestaurantDraft, SettingsErrors } from "../types/settings.types";
import { recordActivity } from "@/shared/utils/local-activity";
import {
  Button,
  LedgerField,
  LedgerSection,
  SignalStrip,
  TextAreaField,
  TextField,
} from "@/shared/components/ui";

export function RestaurantProfile() {
  const settings = useLocalSettings();
  const [draft, setDraft] = useState<RestaurantDraft>({
    displayName: settings.restaurant.displayName,
    legalName: settings.restaurant.legalName,
    phone: settings.restaurant.phone,
    email: settings.restaurant.email,
    address: settings.restaurant.address,
    city: settings.restaurant.city,
    serviceNote: settings.restaurant.serviceNote,
    openingHours: settings.restaurant.openingHours.map((day) => ({ ...day })),
  });
  const [errors, setErrors] = useState<SettingsErrors>({});
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  function update(field: keyof RestaurantDraft, value: string) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  function updateDay(index: number, patch: Partial<OpeningHours>) {
    setDraft((current) => ({
      ...current,
      openingHours: current.openingHours.map((day, dayIndex) =>
        dayIndex === index ? { ...day, ...patch } : day,
      ),
    }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setFeedback("");
    setErrors({});
    const validation = validateRestaurantDraft(draft);
    if (hasErrors(validation)) {
      setErrors(validation);
      setError("Corrigez les champs signalés avant d'enregistrer.");
      return;
    }
    saveSettingsSection("restaurant", {
      displayName: draft.displayName.trim(),
      legalName: draft.legalName.trim(),
      phone: normalizePhone(draft.phone),
      email: draft.email.trim().toLocaleLowerCase("fr-FR"),
      address: draft.address.trim(),
      city: draft.city.trim(),
      serviceNote: draft.serviceNote.trim(),
      openingHours: draft.openingHours.map((day) => ({ ...day })),
      updatedAt: new Date().toISOString(),
    });
    recordActivity({
      actor: settings.profile.fullName || "Propriétaire",
      action: "Paramètres du restaurant mis à jour",
      targetType: "PARAMETRE",
      targetId: "restaurant",
      detail: `${draft.displayName.trim()} · ${draft.city.trim()} · horaires conservés ici.`,
    });
    setFeedback("Paramètres du restaurant enregistrés sur cet appareil.");
  }

  return (
    <div className="space-y-10">
      <SettingsPageHeader
        code="SET-02"
        title="L'identité de la maison, sans faux logo."
        description="Ces informations alimentent les documents imprimés et la fiche publique. Le logo reste un monogramme tant qu'aucun envoi de fichier vérifié n'existe."
      />

      <SettingsFeedback error={error} feedback={feedback} />

      <form onSubmit={submit} className="grid gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(18rem,0.8fr)]">
        <div className="space-y-10">
          <LedgerSection index="01" eyebrow="Identité" title="Nom et coordonnées">
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                id="restaurant-name"
                label="Nom affiché"
                value={draft.displayName}
                onChange={(event) => update("displayName", event.target.value)}
                error={errors.displayName}
                required
              />
              <TextField
                id="restaurant-legal"
                label="Raison sociale"
                value={draft.legalName}
                onChange={(event) => update("legalName", event.target.value)}
                hint="Facultative, utile pour les documents."
              />
              <TextField
                id="restaurant-phone"
                label="Téléphone"
                type="tel"
                inputMode="tel"
                value={draft.phone}
                onChange={(event) => update("phone", event.target.value)}
                error={errors.phone}
                required
              />
              <TextField
                id="restaurant-email"
                label="E-mail"
                type="email"
                inputMode="email"
                value={draft.email}
                onChange={(event) => update("email", event.target.value)}
                error={errors.email}
              />
              <TextField
                id="restaurant-address"
                label="Adresse"
                value={draft.address}
                onChange={(event) => update("address", event.target.value)}
                error={errors.address}
                required
              />
              <TextField
                id="restaurant-city"
                label="Ville"
                value={draft.city}
                onChange={(event) => update("city", event.target.value)}
                error={errors.city}
                required
              />
            </div>
            <div className="mt-5">
              <TextAreaField
                id="restaurant-note"
                label="Note de service affichée"
                value={draft.serviceNote}
                onChange={(event) => update("serviceNote", event.target.value)}
                placeholder="Dernière commande, fermeture exceptionnelle, consignes d'accueil…"
                hint="Visible par l'équipe. Ne pas y placer de donnée personnelle."
              />
            </div>
          </LedgerSection>

          <LedgerSection
            index="02"
            eyebrow="Horaires"
            title="Sept jours, même fermés"
            description="Un jour fermé reste visible : il ne disparaît pas de la semaine."
          >
            {errors.openingHours ? (
              <p role="alert" className="mb-4 border-l-4 border-danger bg-danger-surface px-4 py-3 text-sm font-medium text-danger-ink">
                {errors.openingHours}
              </p>
            ) : null}
            <div className="space-y-2">
              {draft.openingHours.map((day, index) => (
                <div
                  key={day.day}
                  className="grid items-center gap-3 border-b border-border/60 py-3 last:border-b-0 sm:grid-cols-[7rem_8rem_1fr_1fr]"
                >
                  <p className="font-semibold text-ink">{day.day}</p>
                  <label className="inline-flex min-h-11 items-center gap-2 text-sm text-ink-soft">
                    <input
                      type="checkbox"
                      checked={day.closed}
                      onChange={(event) => updateDay(index, { closed: event.target.checked })}
                      className="h-5 w-5 accent-[var(--forest)]"
                    />
                    Fermé
                  </label>
                  <label className="flex items-center gap-2 text-xs text-ink-soft">
                    <span className="sr-only">Ouverture {day.day}</span>
                    <input
                      type="time"
                      value={day.open}
                      disabled={day.closed}
                      onChange={(event) => updateDay(index, { open: event.target.value })}
                      className="min-h-11 w-full rounded-2xl border border-border bg-surface px-3 text-sm text-ink disabled:opacity-50"
                    />
                  </label>
                  <label className="flex items-center gap-2 text-xs text-ink-soft">
                    <span className="sr-only">Fermeture {day.day}</span>
                    <input
                      type="time"
                      value={day.close}
                      disabled={day.closed}
                      onChange={(event) => updateDay(index, { close: event.target.value })}
                      className="min-h-11 w-full rounded-2xl border border-border bg-surface px-3 text-sm text-ink disabled:opacity-50"
                    />
                  </label>
                </div>
              ))}
            </div>
          </LedgerSection>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-ink pt-5">
            <p className="text-xs text-ink-soft">
              Devise fixe : F CFA, montants entiers sans décimale. Fuseau : Africa/Porto-Novo.
            </p>
            <Button type="submit">Enregistrer le restaurant</Button>
          </div>
        </div>

        <aside className="space-y-8">
          <LedgerSection index="03" eyebrow="Vue" title="Ce que verra le client">
            <p className="font-display text-2xl text-ink">
              {draft.displayName || "Nom du restaurant"}
            </p>
            <p className="mt-2 text-sm text-ink-soft">
              {draft.address || "Adresse à compléter"}
              {draft.city ? ` · ${draft.city}` : ""}
            </p>
            <p className="mt-1 text-sm text-ink-soft">{draft.phone || "Téléphone à compléter"}</p>
            <p className="mt-4 border-t border-border pt-3 text-sm font-semibold text-forest">
              {formatOpeningHours(draft.openingHours)}
            </p>
            {draft.serviceNote ? (
              <p className="mt-3 text-xs text-ink-soft">{draft.serviceNote}</p>
            ) : null}
          </LedgerSection>

          <LedgerSection index="04" eyebrow="Réglages fixes" title="Non modifiables ici">
            <dl>
              <LedgerField label="Devise" value="F CFA · sans décimale" />
              <LedgerField label="Fuseau horaire" value="Africa/Porto-Novo" />
              <LedgerField label="Logo" value="Monogramme" detail="Envoi de fichier différé." />
            </dl>
          </LedgerSection>

          <SignalStrip label="Portée réelle" tone="neutral">
            Modifier ces valeurs ne change ni le nom du restaurant ni les droits d&apos;accès. La version en ligne
            devra valider l&apos;appartenance avant toute écriture.
          </SignalStrip>
        </aside>
      </form>
    </div>
  );
}
