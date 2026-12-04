"use client";

import { useState } from "react";
import { useLocalSettings } from "../hooks/use-local-settings";
import { SettingsFeedback } from "./settings-feedback";
import { SettingsPageHeader } from "./settings-page-header";
import { saveSettingsSection } from "../services/local-settings";
import {
  hasErrors,
  notificationChannelLabels,
  notificationChannels,
  notificationEventLabels,
  notificationEvents,
  validateNotificationSettings,
} from "../services/settings-rules";
import type {
  NotificationChannel,
  NotificationEventKey,
  NotificationSettings,
  SettingsErrors,
} from "../types/settings.types";
import { recordActivity } from "@/shared/utils/local-activity";
import { AlertIcon, BellIcon, ClockIcon } from "@/shared/components/icons";
import {
  Button,
  LedgerField,
  LedgerSection,
  SignalStrip,
  StatusBadge,
  TextField,
} from "@/shared/components/ui";

export function NotificationsSettings() {
  const settings = useLocalSettings();
  const [draft, setDraft] = useState<NotificationSettings>({
    ...settings.notifications,
    channels: { ...settings.notifications.channels },
    events: Object.fromEntries(
      notificationEvents.map((event) => [event, [...settings.notifications.events[event]]]),
    ) as NotificationSettings["events"],
  });
  const [errors, setErrors] = useState<SettingsErrors>({});
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  function toggleChannel(channel: NotificationChannel) {
    const enabled = !draft.channels[channel];
    setDraft((current) => ({
      ...current,
      channels: { ...current.channels, [channel]: enabled },
      events: enabled
        ? current.events
        : (Object.fromEntries(
            notificationEvents.map((event) => [
              event,
              current.events[event].filter((item) => item !== channel),
            ]),
          ) as NotificationSettings["events"]),
    }));
  }

  function toggleEventChannel(event: NotificationEventKey, channel: NotificationChannel) {
    if (!draft.channels[channel]) {
      return;
    }
    setDraft((current) => {
      const list = current.events[event];
      const next = list.includes(channel)
        ? list.filter((item) => item !== channel)
        : [...list, channel];
      return {
        ...current,
        events: { ...current.events, [event]: next },
      };
    });
  }

  function save() {
    setError("");
    setFeedback("");
    setErrors({});
    const validation = validateNotificationSettings(draft);
    if (hasErrors(validation)) {
      setErrors(validation);
      setError("Corrigez les réglages signalés avant d'enregistrer.");
      return;
    }
    saveSettingsSection("notifications", {
      ...draft,
      updatedAt: new Date().toISOString(),
    });
    recordActivity({
      actor: settings.profile.fullName || "Propriétaire",
      action: "Préférences de notification mises à jour",
      targetType: "PARAMETRE",
      targetId: "notifications",
      detail: `Silence ${draft.quietHoursStart}–${draft.quietHoursEnd} · aucun envoi réel.`,
    });
    setFeedback("Préférences de notification enregistrées localement.");
  }

  return (
    <div className="space-y-10">
      <SettingsPageHeader
        code="SET-05"
        title="Alerter seulement quand quelqu'un peut agir."
        description="Les canaux et les événements restent séparés. Aucun SMS, e-mail ou message WhatsApp n'est réellement envoyé dans cet aperçu."
      />

      <SettingsFeedback error={error} feedback={feedback} />

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(18rem,0.8fr)]">
        <div className="space-y-10">
          <LedgerSection
            index="01"
            eyebrow="Canaux"
            title="Où prévenir, si le canal existe"
            description="Désactiver un canal retire automatiquement ses sélections dans la matrice."
          >
            <div className="grid gap-3 sm:grid-cols-2">
              {notificationChannels.map((channel) => (
                <label
                  key={channel}
                  className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-card border px-4 ${
                    draft.channels[channel] ? "border-forest bg-sage-pale/40" : "border-border bg-surface"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={draft.channels[channel]}
                    onChange={() => toggleChannel(channel)}
                    className="h-5 w-5 accent-[var(--forest)]"
                  />
                  <span className="text-sm font-semibold text-ink">
                    {notificationChannelLabels[channel]}
                  </span>
                </label>
              ))}
            </div>
          </LedgerSection>

          <LedgerSection
            index="02"
            eyebrow="Matrice"
            title="Quel événement mérite quelle alerte"
            description="Une case vide est un choix explicite : l'événement reste consultable dans le journal."
          >
            {errors.events ? (
              <p role="alert" className="mb-4 border-l-4 border-danger bg-danger-surface px-4 py-3 text-sm font-medium text-danger-ink">
                {errors.events}
              </p>
            ) : null}
            <div className="space-y-4">
              {notificationEvents.map((event) => (
                <div key={event} className="border-b border-border/60 pb-4 last:border-b-0">
                  <p className="font-semibold text-ink">{notificationEventLabels[event]}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {notificationChannels.map((channel) => {
                      const selected = draft.events[event].includes(channel);
                      const available = draft.channels[channel];
                      return (
                        <button
                          key={`${event}-${channel}`}
                          type="button"
                          disabled={!available}
                          aria-pressed={selected}
                          onClick={() => toggleEventChannel(event, channel)}
                          className={`min-h-11 rounded-pill border px-4 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                            selected
                              ? "border-forest bg-forest text-white"
                              : "border-border bg-surface text-ink-soft hover:bg-inset"
                          }`}
                        >
                          {notificationChannelLabels[channel]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </LedgerSection>

          <LedgerSection
            index="03"
            eyebrow="Silence"
            title="Heures sans notification"
            description="Le silence ne bloque jamais l'enregistrement d'une commande ou d'un paiement."
          >
            {errors.quietHours ? (
              <p role="alert" className="mb-4 border-l-4 border-danger bg-danger-surface px-4 py-3 text-sm font-medium text-danger-ink">
                {errors.quietHours}
              </p>
            ) : null}
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                id="quiet-start"
                label="Début du silence"
                type="time"
                value={draft.quietHoursStart}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, quietHoursStart: event.target.value }))
                }
              />
              <TextField
                id="quiet-end"
                label="Fin du silence"
                type="time"
                value={draft.quietHoursEnd}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, quietHoursEnd: event.target.value }))
                }
              />
            </div>
            {errors.quietHours ? null : (
              <p className="mt-3 flex items-center gap-2 text-xs text-ink-soft">
                <ClockIcon className="h-4 w-4" />
                Silence de {draft.quietHoursStart} à {draft.quietHoursEnd}, fuseau Africa/Porto-Novo.
              </p>
            )}
          </LedgerSection>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-ink pt-5">
            <p className="text-xs text-ink-soft">
              Aucun webhook, aucun carnet d&apos;adresses et aucun secret ne sont stockés ici.
            </p>
            <Button type="button" onClick={save}>
              Enregistrer les notifications
            </Button>
          </div>
        </div>

        <aside className="space-y-8">
          <LedgerSection index="04" eyebrow="Résumé" title="Canaux et événements">
            <dl>
              <LedgerField
                label="Canaux actifs"
                value={String(notificationChannels.filter((channel) => draft.channels[channel]).length)}
              />
              <LedgerField
                label="Événements couverts"
                value={String(
                  notificationEvents.filter((event) => draft.events[event].length > 0).length,
                )}
              />
              <LedgerField
                label="Silence"
                value={`${draft.quietHoursStart}–${draft.quietHoursEnd}`}
              />
            </dl>
          </LedgerSection>

          <SignalStrip label="Aucun envoi réel" tone="warning">
            <span className="inline-flex items-start gap-2">
              <BellIcon className="mt-0.5 h-4 w-4 shrink-0" />
              Ces préférences décrivent une intention. Les fournisseurs SMS, e-mail et WhatsApp
              seront branchés côté serveur, avec coût et consentement vérifiés.
            </span>
          </SignalStrip>

          <div className="flex gap-3 border-l-4 border-l-warning bg-warning-surface px-4 py-3">
            <AlertIcon className="mt-0.5 h-5 w-5 text-warning-ink" />
            <p className="text-sm text-ink">
              Une alerte n&apos;est pas une preuve. Un paiement ou une réservation reste vérifié
              dans son écran dédié, jamais uniquement par une notification.
            </p>
          </div>

          <StatusBadge tone="lavender">Aperçu local · aucun fournisseur configuré</StatusBadge>
        </aside>
      </div>
    </div>
  );
}
