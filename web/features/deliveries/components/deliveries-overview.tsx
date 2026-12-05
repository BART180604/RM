"use client";

import Link from "next/link";
import { useLocalDeliveries } from "@/features/deliveries/hooks/use-local-deliveries";
import { demoDeliveries } from "@/features/deliveries/services/demo-deliveries";
import { deliveryStatusLabel, deliveryStatusTone } from "@/features/deliveries/services/delivery-labels";
import { destinationTypeLabel, groupDeliveriesBySlot } from "@/features/deliveries/services/delivery-rules";
import { formatAmount } from "@/features/orders";
import { ArrowRightIcon, DeliveryIcon } from "@/shared/components/icons";
import { Card, DemoNote, EmptyState, StatusBadge, WorkspaceHero } from "@/shared/components/ui";

export function DeliveriesOverview() {
  const local = useLocalDeliveries();
  const groups = groupDeliveriesBySlot([...local, ...demoDeliveries]);

  return (
    <div className="space-y-6">
      <WorkspaceHero
        eyebrow="Livraisons · du comptoir à la porte"
        title="Le bon repas, au bon endroit."
        description="Gardez chaque départ à portée de main : créneau, destination, contact et montant à percevoir."
        image="/images/chicken-braise-demo-rice.jpg"
        primaryHref="/livraisons/nouvelle"
        primaryLabel="Préparer une livraison"
      />

      <div className="flex flex-wrap items-center gap-3">
        <DemoNote />
        <span className="text-xs text-ink-soft">Aucune livraison n’a été transmise au restaurant.</span>
      </div>

      {groups.length === 0 ? (
        <EmptyState
          icon={<DeliveryIcon className="h-8 w-8" />}
          title="Aucune livraison affichée"
          description="Créez une livraison pour vérifier le parcours de préparation et de suivi."
          action={
            <Link
              href="/livraisons/nouvelle"
              className="inline-flex min-h-11 items-center rounded-pill bg-terracotta px-5 text-sm font-semibold text-white"
            >
              Nouvelle livraison
            </Link>
          }
        />
      ) : (
        <div className="space-y-5">
          {groups.map((group) => (
            <Card key={group.slot}>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
                <h2 className="font-display text-lg text-ink">Créneau {group.slot}</h2>
                <StatusBadge tone="neutral">
                  {group.deliveries.length} livraison{group.deliveries.length > 1 ? "s" : ""}
                </StatusBadge>
              </div>
              <div className="divide-y divide-border/70">
                {group.deliveries.map((delivery) => (
                  <article key={delivery.id} className="px-5 py-4">
                    <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/livraisons/${delivery.id}`}
                            className="font-display text-xl text-ink decoration-brand underline-offset-4 hover:underline"
                          >
                            {delivery.id}
                          </Link>
                          <StatusBadge tone={deliveryStatusTone(delivery.status)}>
                            {deliveryStatusLabel(delivery.status)}
                          </StatusBadge>
                        </div>
                        <p className="mt-1 text-sm text-ink-soft">
                          {delivery.customerLabel} · {destinationTypeLabel(delivery.destinationType)} · {delivery.slotLabel}
                        </p>
                      </div>
                    </div>

                    <dl className="mt-4 grid gap-x-4 gap-y-3 border-t border-border/60 pt-3 sm:grid-cols-2 xl:grid-cols-4">
                      <div>
                        <dt className="text-xs font-semibold text-ink-soft">Commande</dt>
                        <dd className="text-sm text-ink">{delivery.orderId}</dd>
                      </div>
                      <div>
                        <dt className="text-xs font-semibold text-ink-soft">Destination</dt>
                        <dd className="text-sm text-ink">{delivery.address}</dd>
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
                        <dt className="text-xs font-semibold text-ink-soft">Montant à la livraison</dt>
                        <dd className="text-sm font-semibold text-ink tabular-nums">
                          {formatAmount(delivery.paymentOnDeliveryCents, delivery.currency)}
                        </dd>
                      </div>
                    </dl>

                    <div className="mt-4 flex justify-end">
                      <Link
                        href={`/livraisons/${delivery.id}`}
                        className="inline-flex min-h-11 items-center gap-2 rounded-pill px-3 text-sm font-semibold text-brand transition-colors hover:bg-brand-tint"
                      >
                        Ouvrir la livraison
                        <ArrowRightIcon className="h-4 w-4" />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
