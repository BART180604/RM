"use client";

import { useState } from "react";
import { useLocalSettings } from "../hooks/use-local-settings";
import { SettingsFeedback } from "./settings-feedback";
import { SettingsPageHeader } from "./settings-page-header";
import { saveSettingsSection } from "../services/local-settings";
import {
  hasErrors,
  paymentMethodLabels,
  validatePaymentSettings,
} from "../services/settings-rules";
import type {
  PaymentMethodKey,
  PaymentMethodSettings,
  PaymentSettings,
  SettingsErrors,
} from "../types/settings.types";
import { recordActivity } from "@/shared/utils/local-activity";
import { AlertIcon, KeyIcon, SyncIcon } from "@/shared/components/icons";
import {
  Button,
  LedgerField,
  LedgerSection,
  SignalStrip,
  StatusBadge,
  TextField,
} from "@/shared/components/ui";

const methodHints: Record<PaymentMethodKey, string> = {
  especes: "Encaissement à la caisse, vérifié par la personne qui tient la caisse.",
  "mobile-money": "Le prestataire doit confirmer avant tout affichage « payé ».",
  carte: "Terminal bancaire ou prestataire, confirmation obligatoire.",
  cheque: "Encaissement différé, jamais considéré comme reçu avant validation.",
};

export function PaymentSettingsForm() {
  const settings = useLocalSettings();
  const [draft, setDraft] = useState<PaymentSettings>({
    ...settings.payments,
    methods: settings.payments.methods.map((method) => ({ ...method })),
  });
  const [errors, setErrors] = useState<SettingsErrors>({});
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  function updateMethod(method: PaymentMethodKey, patch: Partial<PaymentMethodSettings>) {
    setDraft((current) => ({
      ...current,
      methods: current.methods.map((item) =>
        item.method === method ? { ...item, ...patch } : item,
      ),
    }));
  }

  function save() {
    setError("");
    setFeedback("");
    setErrors({});
    const validation = validatePaymentSettings(draft);
    if (hasErrors(validation)) {
      setErrors(validation);
      setError("Corrigez les moyens de paiement signalés avant d'enregistrer.");
      return;
    }
    saveSettingsSection("payments", {
      ...draft,
      updatedAt: new Date().toISOString(),
    });
    recordActivity({
      actor: settings.profile.fullName || "Propriétaire",
      action: "Moyens de paiement mis à jour",
      targetType: "PARAMETRE",
      targetId: "paiements",
      detail: `${draft.methods.filter((method) => method.enabled).length} moyens activés · aucune clé de prestataire stockée.`,
    });
    setFeedback("Moyens de paiement enregistrés localement. Aucune intégration n'est activée.");
  }

  const mobileEnabled = draft.methods.find((method) => method.method === "mobile-money")?.enabled;
  const cardEnabled = draft.methods.find((method) => method.method === "carte")?.enabled;

  return (
    <div className="space-y-10">
      <SettingsPageHeader
        code="SET-04"
        title="Décrire les moyens acceptés, sans simuler un paiement."
        description="Cet écran note quels moyens existent et qui doit confirmer. Il ne contient aucune clé, aucun identifiant de prestataire et n'appelle aucun service de paiement."
      />

      <SettingsFeedback error={error} feedback={feedback} />

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(18rem,0.8fr)]">
        <div className="space-y-10">
          <LedgerSection
            index="01"
            eyebrow="Moyens"
            title="Ce que la caisse peut accepter"
            description="Espèces et chèque se vérifient sur place ; mobile money et carte dépendent d'un prestataire."
          >
            {errors.methods ? (
              <p role="alert" className="mb-4 border-l-4 border-danger bg-danger-surface px-4 py-3 text-sm font-medium text-danger-ink">
                {errors.methods}
              </p>
            ) : null}
            <div className="space-y-3">
              {draft.methods.map((method) => (
                <div
                  key={method.method}
                  className={`rounded-card border p-4 transition-colors ${
                    method.enabled ? "border-forest bg-sage-pale/30" : "border-border bg-surface"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <label className="flex min-h-11 cursor-pointer items-center gap-3">
                      <input
                        type="checkbox"
                        checked={method.enabled}
                        onChange={(event) =>
                          updateMethod(method.method, { enabled: event.target.checked })
                        }
                        className="h-5 w-5 accent-[var(--forest)]"
                      />
                      <span className="font-display text-xl text-ink">
                        {paymentMethodLabels[method.method]}
                      </span>
                    </label>
                    <StatusBadge tone={method.requiresProviderConfirmation ? "warning" : "neutral"}>
                      {method.requiresProviderConfirmation
                        ? "Confirmation prestataire"
                        : "Vérification sur place"}
                    </StatusBadge>
                  </div>
                  <p className="mt-2 text-sm text-ink-soft">{methodHints[method.method]}</p>
                  {method.enabled && method.method !== "especes" ? (
                    <div className="mt-4">
                      <TextField
                        id={`payment-provider-${method.method}`}
                        label="Libellé du prestataire ou du terminal"
                        value={method.providerLabel}
                        onChange={(event) =>
                          updateMethod(method.method, { providerLabel: event.target.value })
                        }
                        placeholder={
                          method.method === "mobile-money"
                            ? "MTN MoMo, Moov Money…"
                            : method.method === "carte"
                              ? "Terminal de la banque…"
                              : "Banque émettrice…"
                        }
                        hint="Un simple libellé. Aucun numéro de compte, aucune clé API."
                      />
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </LedgerSection>

          <LedgerSection
            index="02"
            eyebrow="Intégration"
            title="Ce qui reste à brancher"
            description="Un libellé n'est pas une intégration. L'état ci-dessous sera piloté par l'API et le prestataire."
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                id="payment-mobile-provider"
                label="Prestataire mobile money"
                value={draft.mobileMoneyProvider}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, mobileMoneyProvider: event.target.value }))
                }
                placeholder="MTN MoMo"
                error={errors.mobileMoneyProvider}
                disabled={!mobileEnabled}
                hint="Obligatoire si le mobile money est activé."
              />
              <TextField
                id="payment-card-terminal"
                label="Terminal carte"
                value={draft.cardTerminalLabel}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, cardTerminalLabel: event.target.value }))
                }
                placeholder="Nom du terminal ou de la banque"
                disabled={!cardEnabled}
                hint="Aucun numéro de carte n'est stocké."
              />
            </div>
            <dl className="mt-6">
              <LedgerField
                label="Mobile money"
                value={mobileEnabled ? "Activé · intégration non configurée" : "Désactivé"}
                detail="Un webhook authentifié et idempotent sera requis."
              />
              <LedgerField
                label="Carte bancaire"
                value={cardEnabled ? "Activée · terminal non connecté" : "Désactivée"}
                detail="Aucune donnée de carte sensible ne sera stockée côté client."
              />
              <LedgerField
                label="Clés et secrets"
                value="Aucun dans cet aperçu"
                detail="Ils resteront hors dépôt et hors du navigateur."
              />
            </dl>
          </LedgerSection>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-ink pt-5">
            <p className="text-xs text-ink-soft">
              Le montant reste en XOF entier, sans décimale ni flottant.
            </p>
            <Button type="button" onClick={save}>
              Enregistrer les moyens
            </Button>
          </div>
        </div>

        <aside className="space-y-8">
          <LedgerSection index="03" eyebrow="Garde-fou" title="Jamais payé sans preuve">
            <div className="flex gap-3">
              <SyncIcon className="mt-0.5 h-5 w-5 text-warning-ink" />
              <p className="text-sm text-ink">
                Un paiement électronique ne sera affiché « confirmé » qu&apos;après vérification du
                prestataire. Hors ligne, seul un brouillon peut être conservé.
              </p>
            </div>
          </LedgerSection>

          <LedgerSection index="04" eyebrow="Sécurité" title="Aucun secret ici">
            <div className="flex gap-3">
              <KeyIcon className="mt-0.5 h-5 w-5 text-forest" />
              <p className="text-sm text-ink-soft">
                Les clés d&apos;API, mots de passe de prestataire et secrets de webhook ne doivent
                jamais apparaître dans un formulaire web, un journal ou une variable{" "}
                <code className="rounded bg-inset px-1 py-0.5 text-xs">NEXT_PUBLIC_*</code>.
              </p>
            </div>
          </LedgerSection>

          <div className="flex gap-3 border-l-4 border-l-warning bg-warning-surface px-4 py-3">
            <AlertIcon className="mt-0.5 h-5 w-5 text-warning-ink" />
            <p className="text-sm text-ink">
              Cet aperçu ne déclenche aucun encaissement, aucun remboursement et aucune
              réconciliation de caisse.
            </p>
          </div>

          <SignalStrip label="Portée locale" tone="neutral">
            Enregistrer ce formulaire ne modifie que cet appareil. L&apos;API devra refuser toute
            configuration hors du tenant et du rôle autorisé.
          </SignalStrip>
        </aside>
      </div>
    </div>
  );
}
