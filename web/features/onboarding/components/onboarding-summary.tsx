"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { modeLabels } from "@/features/settings/services/settings-rules";
import { recordActivity } from "@/shared/utils/local-activity";
import { formatXofAmount } from "@/shared/utils/formatPrice";
import { CheckIcon, PencilIcon } from "@/shared/components/icons";
import { Button, SignalStrip, StatusBadge } from "@/shared/components/ui";
import { useLocalOnboarding } from "../hooks/use-local-onboarding";
import {
  applyOnboardingPayments,
  applyOnboardingRestaurant,
  saveOnboarding,
} from "../services/local-onboarding";
import {
  activityLabels,
  channelLabels,
  isOnboardingReady,
  onboardingSteps,
  paymentSummary,
  validateActivity,
  validatePayments,
  validateRestaurant,
} from "../services/onboarding-rules";

export function OnboardingSummary() {
  const router = useRouter();
  const onboarding = useLocalOnboarding();
  const [error, setError] = useState("");
  const [finishing, setFinishing] = useState(false);

  const restaurantErrors = validateRestaurant(onboarding);
  const activityErrors = validateActivity(onboarding);
  const paymentErrors = validatePayments(
    onboarding.paymentMethods,
    onboarding.mobileMoneyProvider,
  );
  const blockers = [
    ...Object.values(restaurantErrors),
    ...Object.values(activityErrors),
    ...Object.values(paymentErrors),
  ].filter(Boolean);
  const ready = isOnboardingReady(onboarding);

  function finish() {
    if (!ready) {
      setError("Complétez les informations signalées avant de terminer la configuration.");
      return;
    }
    setError("");
    setFinishing(true);
    try {
      applyOnboardingRestaurant(onboarding);
      applyOnboardingPayments(onboarding);
      saveOnboarding({ completedAt: new Date().toISOString() });
      recordActivity({
        actor: "Propriétaire",
        action: "Configuration initiale terminée",
        targetType: "PARAMETRE",
        targetId: "onboarding",
        detail: onboarding.restaurant.name.trim() || "Restaurant sans nom",
      });
      router.push("/tableau-de-bord");
    } catch (caught) {
      setFinishing(false);
      setError(
        caught instanceof Error
          ? caught.message
          : "La configuration n'a pas pu être finalisée sur cet appareil.",
      );
    }
  }

  return (
    <div className="space-y-6">
      {onboarding.completedAt ? (
        <p className="border-l-4 border-success bg-sage-pale px-3 py-2 text-sm font-medium text-forest-text" role="status">
          Configuration déjà terminée le{" "}
          {new Intl.DateTimeFormat("fr-FR", {
            timeZone: "Africa/Porto-Novo",
            dateStyle: "long",
          }).format(new Date(onboarding.completedAt))}
          . Vous pouvez la reprendre ou revenir au tableau de bord.
        </p>
      ) : null}

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-ink pb-2">
          <p className="eyebrow text-brand">Récapitulatif</p>
          <StatusBadge tone={ready ? "success" : "warning"}>
            {ready ? "Prêt à terminer" : "À compléter"}
          </StatusBadge>
        </div>

        <dl className="divide-y divide-border/70">
          <Row label="Mode de travail" value={modeLabels[onboarding.mode]} href="/onboarding" />
          <Row
            label="Restaurant"
            value={
              onboarding.restaurant.name.trim()
                ? `${onboarding.restaurant.name.trim()}${
                    onboarding.restaurant.city.trim()
                      ? ` · ${onboarding.restaurant.city.trim()}`
                      : ""
                  }`
                : "Nom non renseigné"
            }
            href="/onboarding/etablissement"
          />
          <Row
            label="Activité"
            value={
              activityLabels[onboarding.restaurant.activity] ??
              onboarding.restaurant.activity ??
              "Non précisée"
            }
            href="/onboarding/etablissement"
          />
          <Row
            label="Canaux de service"
            value={
              onboarding.channels.length > 0
                ? onboarding.channels.map((channel) => channelLabels[channel]).join(" · ")
                : "Aucun canal choisi"
            }
            href="/onboarding/activite"
          />
          <Row
            label="Service à table"
            value={onboarding.tableService ? "Oui, plan de salle facultatif" : "Non"}
            href="/onboarding/activite"
          />
          <Row
            label="Paiements"
            value={paymentSummary(onboarding.paymentMethods)}
            href="/onboarding/paiements"
          />
          {onboarding.mobileMoneyProvider.trim() ? (
            <Row
              label="Mobile money"
              value={`${onboarding.mobileMoneyProvider.trim()} — confirmation prestataire requise`}
              href="/onboarding/paiements"
            />
          ) : null}
          <Row
            label="Premiers plats"
            value={
              onboarding.quickItems.length > 0
                ? `${onboarding.quickItems.length} plat${onboarding.quickItems.length > 1 ? "s" : ""} ajouté${onboarding.quickItems.length > 1 ? "s" : ""}`
                : "Aucun plat ajouté (carte exemple disponible)"
            }
            href="/onboarding/menu"
          />
          <Row
            label="Équipe"
            value={
              onboarding.teamInviteEmail.trim()
                ? `${onboarding.teamInviteEmail.trim()} — invitation non envoyée`
                : "Aucune invitation préparée"
            }
            href="/onboarding/equipe"
          />
        </dl>
      </div>

      {onboarding.quickItems.length > 0 ? (
        <div>
          <p className="eyebrow text-ink-soft">Plats créés pendant la configuration</p>
          <ul className="mt-2">
            {onboarding.quickItems.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border/60 py-2 text-sm last:border-b-0"
              >
                <span className="text-ink">
                  {item.name}
                  <span className="ml-2 text-xs text-ink-soft">{item.categoryName}</span>
                </span>
                <span className="font-semibold text-forest-text tabular-nums">
                  {formatXofAmount(item.priceCents)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {blockers.length > 0 ? (
        <div className="border-l-4 border-warning bg-warning-surface/60 px-3 py-2">
          <p className="text-sm font-semibold text-warning-ink">
            Encore {blockers.length} point{blockers.length > 1 ? "s" : ""} à compléter :
          </p>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-ink">
            {blockers.map((blocker) => (
              <li key={blocker}>{blocker}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {error ? (
        <p className="text-sm font-medium text-danger" role="alert">
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {onboardingSteps.slice(0, 4).map((step) => (
          <Link
            key={step.id}
            href={step.href}
            className="inline-flex min-h-9 items-center gap-1 border-b border-border text-xs font-semibold text-ink-soft hover:text-forest-text"
          >
            <PencilIcon className="h-3.5 w-3.5" />
            Modifier {step.label.toLocaleLowerCase("fr-FR")}
          </Link>
        ))}
      </div>

      <SignalStrip label="Exemples · données sur cet appareil" tone="warning">
        Terminer la configuration enregistre ces choix sur cet appareil uniquement. Aucun compte,
        aucune invitation, aucun paiement et aucune écriture en ligne ne sont créés.
      </SignalStrip>

      <div className="flex flex-col gap-3 sm:flex-row-reverse">
        <Button
          type="button"
          size="lg"
          fullWidth
          onClick={finish}
          disabled={!ready || finishing}
        >
          <CheckIcon className="h-4 w-4" />
          {finishing ? "Enregistrement…" : "Terminer la configuration"}
        </Button>
        <Link
          href="/onboarding/equipe"
          className="inline-flex min-h-12 items-center justify-center rounded-pill border border-border px-5 text-sm font-semibold text-ink-soft transition-colors hover:bg-surface-muted"
        >
          Retour
        </Link>
      </div>
    </div>
  );
}

function Row({ label, value, href }: { label: string; value: string; href: string }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2 py-2.5">
      <dt className="text-xs font-semibold uppercase tracking-micro text-ink-soft">{label}</dt>
      <dd className="flex items-center gap-2 text-right text-sm text-ink">
        {value}
        <Link
          href={href}
          aria-label={`Modifier : ${label}`}
          className="text-ink-soft transition-colors hover:text-brand"
        >
          <PencilIcon className="h-3.5 w-3.5" />
        </Link>
      </dd>
    </div>
  );
}
