"use client";

import { useState, type FormEvent } from "react";
import { useLocalSettings } from "../hooks/use-local-settings";
import { SettingsFeedback } from "./settings-feedback";
import { SettingsPageHeader } from "./settings-page-header";
import { saveSettingsSection } from "../services/local-settings";
import {
  deactivateEstablishment,
  formatPhone,
  hasErrors,
  normalizePhone,
  upsertEstablishment,
  validateEstablishmentDraft,
} from "../services/settings-rules";
import type { Establishment, EstablishmentDraft, SettingsErrors } from "../types/settings.types";
import { recordActivity } from "@/shared/utils/local-activity";
import { AlertIcon, PinIcon, PlusIcon } from "@/shared/components/icons";
import {
  Button,
  LedgerField,
  LedgerSection,
  SignalStrip,
  StatusBadge,
  TextAreaField,
  TextField,
} from "@/shared/components/ui";

const emptyDraft: EstablishmentDraft = { name: "", city: "", phone: "", note: "" };

let fallbackCounter = 0;

function localId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `ETB-LOCAL-${crypto.randomUUID()}`;
  }
  fallbackCounter += 1;
  return `ETB-LOCAL-${Date.now()}-${fallbackCounter}`;
}

function formatClosedAt(value: string | null): string {
  if (!value) {
    return "";
  }
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Africa/Porto-Novo",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

export function EstablishmentsSettings() {
  const settings = useLocalSettings();
  const [draft, setDraft] = useState<EstablishmentDraft>(emptyDraft);
  const [errors, setErrors] = useState<SettingsErrors>({});
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const establishments = settings.establishments;

  function update(field: keyof EstablishmentDraft, value: string) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  function persist(next: Establishment[], message: string) {
    saveSettingsSection("establishments", next);
    setFeedback(message);
  }

  function addEstablishment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setFeedback("");
    setErrors({});
    const validation = validateEstablishmentDraft(draft, establishments);
    if (hasErrors(validation)) {
      setErrors(validation);
      setError("Corrigez les champs signalés avant d'ajouter.");
      return;
    }
    const now = new Date();
    const establishment: Establishment = {
      id: localId(),
      name: draft.name.trim(),
      city: draft.city.trim(),
      phone: normalizePhone(draft.phone),
      isPrimary: false,
      active: true,
      note: draft.note.trim(),
      createdAt: now.toISOString(),
      closedAt: null,
      origin: "local",
    };
    persist(
      upsertEstablishment(establishments, establishment),
      "Établissement ajouté ici. Aucun compte en ligne n'est créé.",
    );
    recordActivity({
      actor: settings.profile.fullName || "Propriétaire",
      action: "Établissement ajouté",
      targetType: "PARAMETRE",
      targetId: establishment.id,
      detail: `${establishment.name} · ${establishment.city}.`,
    });
    setDraft(emptyDraft);
  }

  function setPrimary(establishment: Establishment) {
    setError("");
    persist(
      upsertEstablishment(establishments, { ...establishment, isPrimary: true }),
      `${establishment.name} devient l'établissement principal sur cet appareil.`,
    );
    recordActivity({
      actor: settings.profile.fullName || "Propriétaire",
      action: "Établissement principal modifié",
      targetType: "PARAMETRE",
      targetId: establishment.id,
      detail: establishment.name,
    });
  }

  function close(establishment: Establishment) {
    setError("");
    setFeedback("");
    if (
      !window.confirm(
        `Fermer « ${establishment.name} » ? Il restera visible et son historique sera conservé.`,
      )
    ) {
      return;
    }
    try {
      const next = deactivateEstablishment(establishments, establishment.id, new Date());
      persist(next, "Établissement fermé. Aucune donnée n'a été supprimée.");
      recordActivity({
        actor: settings.profile.fullName || "Propriétaire",
        action: "Établissement fermé",
        targetType: "PARAMETRE",
        targetId: establishment.id,
        detail: `${establishment.name} · fermeture tracée, historique conservé.`,
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "La fermeture n'a pas pu être enregistrée.");
    }
  }

  const active = establishments.filter((item) => item.active);

  return (
    <div className="space-y-10">
      <SettingsPageHeader
        code="SET-06"
        title="Plusieurs points de vente, un seul restaurant."
        description="Chaque établissement conserve son historique. Une fermeture est un statut, jamais une suppression, et le dernier établissement actif ne peut pas être fermé."
      />

      <SettingsFeedback error={error} feedback={feedback} />

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(18rem,0.8fr)]">
        <div className="space-y-10">
          <LedgerSection
            index="01"
            eyebrow="Liste"
            title={`${active.length} établissement${active.length > 1 ? "s" : ""} actif${active.length > 1 ? "s" : ""}`}
            description="L'établissement principal reçoit les créations par défaut. Le changement reste manuel."
          >
            <div className="space-y-3">
              {establishments.map((establishment) => (
                <article
                  key={establishment.id}
                  className={`rounded-card border p-4 ${
                    establishment.active ? "border-border bg-surface" : "border-dashed border-border bg-inset/50"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="flex flex-wrap items-center gap-2 font-display text-xl text-ink">
                        {establishment.name}
                        {establishment.isPrimary ? <StatusBadge tone="sage">Principal</StatusBadge> : null}
                        {!establishment.active ? <StatusBadge tone="neutral">Fermé</StatusBadge> : null}
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-soft">
                        <PinIcon className="h-4 w-4" />
                        {establishment.city} · {formatPhone(establishment.phone)}
                      </p>
                      {establishment.note ? (
                        <p className="mt-2 text-sm text-ink-soft">{establishment.note}</p>
                      ) : null}
                      {!establishment.active ? (
                        <p className="mt-2 text-xs text-ink-soft">
                          Fermé le {formatClosedAt(establishment.closedAt)} · conservé pour
                          l&apos;historique.
                        </p>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {establishment.active && !establishment.isPrimary ? (
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => setPrimary(establishment)}
                        >
                          Définir principal
                        </Button>
                      ) : null}
                      {establishment.active ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => close(establishment)}
                        >
                          Fermer
                        </Button>
                      ) : null}
                    </div>
                  </div>
                  <p className="mt-3 border-t border-border/60 pt-2 text-xs text-ink-soft">
                    Créé le {formatClosedAt(establishment.createdAt)} ·{" "}
                    {establishment.origin === "demo" ? "exemple" : "ajouté ici"}
                  </p>
                </article>
              ))}
            </div>
          </LedgerSection>

          <LedgerSection
            index="02"
            eyebrow="Ajout"
            title="Créer un point de vente"
            description="Le nom, la ville et un téléphone suffisent. Aucun identifiant technique n'est saisi à la main."
          >
            <form onSubmit={addEstablishment} className="grid gap-5 sm:grid-cols-2">
              <TextField
                id="establishment-name"
                label="Nom de l'établissement"
                value={draft.name}
                onChange={(event) => update("name", event.target.value)}
                placeholder="Le Comptoir — quartier…"
                error={errors.name}
                required
              />
              <TextField
                id="establishment-city"
                label="Ville"
                value={draft.city}
                onChange={(event) => update("city", event.target.value)}
                error={errors.city}
                required
              />
              <TextField
                id="establishment-phone"
                label="Téléphone"
                type="tel"
                inputMode="tel"
                value={draft.phone}
                onChange={(event) => update("phone", event.target.value)}
                error={errors.phone}
                required
              />
              <div className="hidden sm:block" />
              <div className="sm:col-span-2">
                <TextAreaField
                  id="establishment-note"
                  label="Note interne"
                  value={draft.note}
                  onChange={(event) => update("note", event.target.value)}
                  placeholder="Service du midi, particularité d'accès…"
                />
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" variant="secondary">
                  <PlusIcon className="h-4 w-4" />
                  Ajouter l&apos;établissement
                </Button>
              </div>
            </form>
          </LedgerSection>
        </div>

        <aside className="space-y-8">
          <LedgerSection index="03" eyebrow="Règles" title="Ce qui est garanti">
            <dl>
              <LedgerField label="Suppression" value="Jamais" detail="Fermeture avec date conservée." />
              <LedgerField label="Dernier actif" value="Non fermable" detail="Créer un autre point d'abord." />
              <LedgerField label="Principal" value="Un seul à la fois" />
              <LedgerField label="Restaurant" value="Non éditable" detail="Vient de la connexion sécurisée." />
            </dl>
          </LedgerSection>

          <SignalStrip label="Aucun compte créé" tone="warning">
            <span className="inline-flex items-start gap-2">
              <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
              L&apos;ajout d&apos;un établissement ici ne crée ni organisation, ni abonnement, ni accès. Le
              restaurant et le rôle doivent être vérifiés avant toute action partagée.
            </span>
          </SignalStrip>
        </aside>
      </div>
    </div>
  );
}
