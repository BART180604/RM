"use client";

import Link from "next/link";
import { ArrowRightIcon } from "@/shared/components/icons";
import { Button, Card, CardContent, CardHeader, DemoNote, EmptyState, PageHeader, StatusBadge } from "@/shared/components/ui";
import { useLocalDrafts } from "../hooks/use-local-drafts";
import { findDemoOrder } from "../services/demo-orders";
import { calculateLineTotalCents, formatAmount, formatChannelLabel } from "../services/order-draft";
import { statusEntries, statusLabel, statusTone } from "../services/status-labels";
import { PreparationTicket } from "./preparation-ticket";

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Africa/Porto-Novo",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function OrderDetail({ id }: { id: string }) {
  const drafts = useLocalDrafts();
  const order = drafts.find((draft) => draft.id === id) ?? findDemoOrder(id) ?? null;

  if (order === null) {
    return (
      <EmptyState
        icon={<ArrowRightIcon className="h-8 w-8" />}
        title="Commande introuvable"
        description="Cet aperçu ne conserve que les brouillons créés sur cet appareil et quelques exemples fournis."
        action={
          <Link
            href="/commandes"
            className="inline-flex min-h-11 items-center rounded-pill bg-forest px-5 text-sm font-semibold text-white"
          >
            Retour aux commandes
          </Link>
        }
      />
    );
  }

  const local = drafts.some((draft) => draft.id === id);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <PageHeader
          eyebrow="Commandes · ORD-04 · ORD-05"
          title={order.id}
          description={`${order.customerLabel} · ${formatChannelLabel(order.channel)} · ${formatDate(order.createdAt)}`}
        />
        <div className="flex flex-wrap items-center gap-3">
          <DemoNote />
          {local ? <StatusBadge tone="lavender">Brouillon local</StatusBadge> : <StatusBadge tone="neutral">Exemple</StatusBadge>}
          <Button variant="secondary" onClick={() => window.print()}>
            Imprimer le ticket
          </Button>
        </div>
      </div>

      <Card variant="editorial">
        <CardHeader
          title="Quatre états indépendants"
          description="Aucun état n’est fusionné : commande, préparation, livraison et paiement restent distincts."
          action={<StatusBadge tone="sage">Garde-fou métier</StatusBadge>}
        />
        <CardContent>
          <dl className="grid gap-x-4 gap-y-4 sm:grid-cols-2 xl:grid-cols-4">
            {statusEntries(order.statuses).map((entry) => (
              <div key={entry.key} className="border-l border-border/70 pl-3">
                <dt className="text-xs font-bold uppercase tracking-[0.12em] text-ink-soft">{entry.label}</dt>
                <dd className="mt-2">
                  <StatusBadge tone={statusTone(entry.value)}>{statusLabel(entry.value)}</StatusBadge>
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-xs leading-5 text-ink-soft">
            Le paiement reste « en attente » tant qu’aucune confirmation serveur ou caisse n’a été vérifiée.
          </p>
        </CardContent>
      </Card>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(20rem,0.9fr)]">
        <div className="space-y-5">
          <Card variant="editorial">
            <CardHeader
              title="Lignes de commande"
              description="Nom, prix, options et instruction sont figés sur la ligne."
              action={<StatusBadge tone="neutral">{order.lines.length} ligne{order.lines.length > 1 ? "s" : ""}</StatusBadge>}
            />
            <CardContent className="space-y-3">
              {order.lines.map((line) => (
                <article key={line.id} className="border-b border-border/60 py-4 last:border-0">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-display text-lg text-ink">
                        {line.quantity} × {line.nameSnapshot}
                      </p>
                      <p className="mt-1 text-xs text-ink-soft tabular-nums">
                        Prix conservé : {formatAmount(line.unitPriceCents, order.currency)}
                      </p>
                    </div>
                    <p className="font-display text-lg text-forest tabular-nums">
                      {formatAmount(calculateLineTotalCents(line), order.currency)}
                    </p>
                  </div>
                  {line.options.length > 0 ? (
                    <ul className="mt-3 flex flex-wrap gap-2">
                      {line.options.map((option) => (
                        <li key={`${line.id}-${option.groupId}-${option.choiceId}`}>
                          <StatusBadge tone="neutral">
                            {option.groupLabel} : {option.choiceLabel}
                            {option.priceDeltaCents > 0
                              ? ` +${formatAmount(option.priceDeltaCents, order.currency)}`
                              : ""}
                          </StatusBadge>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {line.instruction ? (
                    <p className="mt-3 rounded-xl bg-surface-muted px-3 py-2 text-sm text-ink">
                      Instruction : {line.instruction}
                    </p>
                  ) : null}
                </article>
              ))}
            </CardContent>
          </Card>

          <PreparationTicket order={order} />
        </div>

        <Card className="xl:sticky xl:top-24 xl:self-start">
          <CardHeader
            title="Historique"
            description="Les transitions sensibles seront tracées côté serveur."
            action={<StatusBadge tone="lavender">Local</StatusBadge>}
          />
          <CardContent>
            <ol className="space-y-4">
              {order.history.map((entry) => (
                <li key={entry.id} className="flex gap-3">
                  <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-forest" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-bold text-ink">{entry.label}</p>
                    <p className="mt-0.5 text-xs text-ink-soft">{entry.detail}</p>
                    <p className="mt-1 text-xs text-ink-soft">{formatDate(entry.createdAt)}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-5 rounded-2xl bg-surface-muted px-4 py-3 text-xs leading-5 text-ink-soft">
              Une modification après envoi en cuisine sera historisée et communiquée lorsque l’API sera branchée.
            </p>
            <Link
              href="/commandes"
              className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-pill border border-border px-4 text-sm font-semibold text-forest transition-colors hover:bg-sage-pale"
            >
              Retour aux commandes
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
