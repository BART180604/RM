"use client";

import Link from "next/link";
import { useState } from "react";
import { useLocalDeliveries } from "@/features/deliveries/hooks/use-local-deliveries";
import { demoDeliveries } from "@/features/deliveries/services/demo-deliveries";
import { deliveryStatusLabel, deliveryStatusTone } from "@/features/deliveries/services/delivery-labels";
import { destinationTypeLabel, transitionDelivery } from "@/features/deliveries/services/delivery-rules";
import { saveDelivery } from "@/features/deliveries/services/local-deliveries";
import type { DeliveryStatus } from "@/features/deliveries/types/deliveries.types";
import { formatAmount } from "@/features/orders";
import { ArrowRightIcon, DeliveryIcon } from "@/shared/components/icons";
import {
  Button,
  DemoNote,
  EmptyState,
  EditorialHeader,
  StatusBadge,
  TextAreaField,
  TextField,
} from "@/shared/components/ui";

const transitions: { label: string; from: DeliveryStatus; to: DeliveryStatus }[] = [
  { label: "Prendre en charge", from: "A_AFFECTER", to: "EN_ROUTE" },
  { label: "Marquer livrée", from: "EN_ROUTE", to: "LIVREE" },
  { label: "Signaler un incident", from: "A_AFFECTER", to: "INCIDENT" },
  { label: "Signaler un incident", from: "EN_ROUTE", to: "INCIDENT" },
  { label: "Reprendre après incident", from: "INCIDENT", to: "EN_ROUTE" },
];

function formatEventDate(iso: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Africa/Porto-Novo",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function DeliveryDetail({ deliveryId }: { deliveryId: string }) {
  const local = useLocalDeliveries();
  const [actor, setActor] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const found =
    local.find((item) => item.id === deliveryId) ?? demoDeliveries.find((item) => item.id === deliveryId) ?? null;

  if (found === null) {
    return (
      <EmptyState
        icon={<DeliveryIcon className="h-8 w-8" />}
        title="Livraison introuvable"
        description="Les livraisons créées sur cet appareil et les exemples fournis sont visibles ici."
        action={
          <Link
            href="/livraisons"
            className="inline-flex min-h-11 items-center rounded-pill bg-forest px-5 text-sm font-semibold text-white"
          >
            Retour aux livraisons
          </Link>
        }
      />
    );
  }

  const delivery = found;

  function canApply(target: DeliveryStatus): boolean {
    try {
      transitionDelivery(delivery, target, {
        actor: "Vérification",
        note: "",
        at: new Date().toISOString(),
      });
      return true;
    } catch {
      return false;
    }
  }

  function apply(target: DeliveryStatus) {
    setError("");
    try {
      const next = transitionDelivery(delivery, target, {
        actor,
        note,
        at: new Date().toISOString(),
      });
      saveDelivery(next);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Impossible d’enregistrer ce changement de statut.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <EditorialHeader
          kicker="Livraisons"
          title={delivery.id}
          description={`${delivery.customerLabel} · ${delivery.slotLabel}`}
        />
        <div className="flex flex-wrap items-center gap-3 page-reveal__item" style={{ animationDelay: "280ms" }}>
          <DemoNote />
          <StatusBadge tone={deliveryStatusTone(delivery.status)}>{deliveryStatusLabel(delivery.status)}</StatusBadge>
          <Link
            href={`/livraisons/${delivery.id}/modifier`}
            className="inline-flex min-h-12 items-center gap-2 rounded-pill border border-border bg-surface px-5 text-sm font-semibold text-ink transition-colors hover:bg-surface-muted"
          >
            Modifier
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border/70 pb-5">
        <div className="page-reveal__item" style={{ animationDelay: "320ms" }}>
          <p className="detail-focus-kicker"><span className="dashboard-focus-pulse" aria-hidden="true" />{deliveryStatusLabel(delivery.status)}</p>
          <p className="detail-focus-number mt-2">{formatAmount(delivery.paymentOnDeliveryCents, delivery.currency)}</p>
          <p className="mt-2 text-sm text-ink-soft">À percevoir à la livraison · {delivery.address}</p>
        </div>
        <p className="page-reveal__item text-sm font-semibold text-forest-text" style={{ animationDelay: "360ms" }}>
          Créneau {delivery.slotLabel}
        </p>
      </div>

      <section className="ledger-panel">
        <div className="ledger-panel__head">
          <div>
            <h2 className="ledger-panel__title">Détails de la livraison</h2>
            <p className="ledger-panel__desc">Les informations saisies restent lisibles, sans géolocalisation permanente ni carte.</p>
          </div>
          <StatusBadge tone="neutral">{delivery.orderId}</StatusBadge>
        </div>
        <div className="ledger-panel__body">
          <dl className="grid gap-x-4 gap-y-3 sm:grid-cols-2 xl:grid-cols-3">
            <div>
              <dt className="text-xs font-semibold text-ink-soft">Destination</dt>
              <dd className="text-sm text-ink">{delivery.address}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-ink-soft">Repère</dt>
              <dd className="text-sm text-ink">{delivery.landmark || "Aucun repère renseigné"}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-ink-soft">Téléphone</dt>
              <dd>
                <a
                  href={`tel:${delivery.phone}`}
                  className="inline-flex min-h-11 items-center text-sm font-semibold text-brand underline-offset-4 hover:underline"
                >
                  Appeler {delivery.phone}
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-ink-soft">Créneau</dt>
              <dd className="text-sm text-ink">{delivery.slotLabel}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-ink-soft">Type de destination</dt>
              <dd className="text-sm text-ink">{destinationTypeLabel(delivery.destinationType)}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-ink-soft">Commande</dt>
              <dd className="text-sm text-ink">{delivery.orderId}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-ink-soft">Paiement à la livraison</dt>
              <dd className="text-sm font-semibold text-ink tabular-nums">
                {formatAmount(delivery.paymentOnDeliveryCents, delivery.currency)}
              </dd>
            </div>
            {delivery.assignedTo ? (
              <div>
                <dt className="text-xs font-semibold text-ink-soft">Livreur</dt>
                <dd className="text-sm text-ink">{delivery.assignedTo}</dd>
              </div>
            ) : null}
          </dl>
        </div>
      </section>

      <section className="ledger-panel">
        <div className="ledger-panel__head">
          <div>
            <h2 className="ledger-panel__title">Changer le statut</h2>
            <p className="ledger-panel__desc">Indiquez l’auteur et une note : chaque changement est horodaté dans le suivi.</p>
          </div>
        </div>
        <div className="ledger-panel__body space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <TextField
              id="delivery-actor"
              label="Acteur du changement"
              placeholder="Ex. : Livreur du jour"
              value={actor}
              onChange={(event) => setActor(event.target.value)}
            />
            <TextAreaField
              id="delivery-note"
              label="Note"
              placeholder="Ex. : colis remis au guichet"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              hint="Facultative. Le motif est conservé avec l’heure du changement."
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {transitions.map((action) => {
              const available = delivery.status === action.from && canApply(action.to);
              return (
                <div key={`${action.label}-${action.from}`} className="space-y-1">
                  <Button
                    variant={action.to === "INCIDENT" ? "secondary" : "primary"}
                    disabled={!available}
                    onClick={() => apply(action.to)}
                    fullWidth
                  >
                    {action.label}
                  </Button>
                  {!available ? (
                    <p className="text-xs leading-5 text-ink-soft">
                      Action indisponible : « {action.label} » n’est possible que depuis «{" "}
                      {deliveryStatusLabel(action.from)} ». Statut actuel : « {deliveryStatusLabel(delivery.status)} ».
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>

          {error ? (
            <p className="rounded-2xl bg-danger-surface px-4 py-3 text-sm font-medium text-danger-ink" role="alert">
              {error}
            </p>
          ) : null}
        </div>
      </section>

      <section className="ledger-panel">
        <div className="ledger-panel__head">
          <div>
            <h2 className="ledger-panel__title">Suivi de la livraison</h2>
            <p className="ledger-panel__desc">Les étapes sont affichées avec leur heure et leur détail, pas seulement par une couleur.</p>
          </div>
          <StatusBadge tone={deliveryStatusTone(delivery.status)}>
            {deliveryStatusLabel(delivery.status)}
          </StatusBadge>
        </div>
        <div className="ledger-panel__body">
          <ol className="space-y-3">
            {delivery.timeline.map((event, index) => (
              <li key={event.id} className="ledger-panel__inset flex flex-wrap items-start gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-ink">{event.label}</p>
                  <p className="mt-1 text-xs leading-5 text-ink-soft">{event.detail}</p>
                  <p className="mt-1 text-xs text-ink-soft">{formatEventDate(event.createdAt)}</p>
                </div>
                {index === delivery.timeline.length - 1 ? (
                  <StatusBadge tone={deliveryStatusTone(delivery.status)}>
                    {deliveryStatusLabel(delivery.status)}
                  </StatusBadge>
                ) : (
                  <span className="text-xs text-ink-soft">Étape {index + 1}</span>
                )}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <Link
        href="/livraisons"
        className="inline-flex min-h-11 items-center rounded-pill px-3 text-sm font-semibold text-brand transition-colors hover:bg-brand-tint"
      >
        Retour aux livraisons
      </Link>
    </div>
  );
}
