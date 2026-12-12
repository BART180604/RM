"use client";

import Link from "next/link";
import Image from "next/image";
import { useMemo, type ComponentType, type ReactNode } from "react";
import { Card, CardContent, CardHeader, DemoNote, StatusBadge } from "@/shared/components/ui";
import {
  AlertIcon,
  ArrowRightIcon,
  ClockIcon,
  DeliveryIcon,
  FinanceIcon,
  OrdersIcon,
  ProductionIcon,
  SparkIcon,
} from "@/shared/components/icons";
import {
  demoOrders,
  formatAmount,
  useLocalDrafts,
} from "@/features/orders";
import { useLocalPayments } from "@/features/payments/hooks/use-local-payments";
import { demoPayments } from "@/features/payments/services/demo-payments";
import { useLocalProductionState } from "@/features/production/hooks/use-local-productions";
import { useLocalDeliveries } from "@/features/deliveries/hooks/use-local-deliveries";
import { demoDeliveries } from "@/features/deliveries/services/demo-deliveries";
import {
  deliveryStatusLabel,
  deliveryStatusTone,
} from "@/features/deliveries/services/delivery-labels";
import { useLocalInventory } from "@/features/inventory/hooks/use-local-inventory";
import { useLocalCashSessions } from "@/features/cash/hooks/use-local-cash-sessions";
import { useLocalActivity } from "@/shared/hooks/use-local-activity";
import { formatRelativeTime } from "@/shared/utils/relative-time";
import {
  buildDashboardSnapshot,
  type DashboardActionIcon,
} from "../services/dashboard-rules";

type Tone = "neutral" | "success" | "warning" | "danger" | "sage" | "lavender";
type KpiKind = "orders" | "production" | "payments" | "alerts";

const actionIcons: Record<DashboardActionIcon, ComponentType<{ className?: string }>> = {
  orders: OrdersIcon,
  production: ProductionIcon,
  delivery: DeliveryIcon,
  cash: FinanceIcon,
  stock: AlertIcon,
  payment: FinanceIcon,
};

function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

function KpiCard({
  index,
  label,
  value,
  detail,
  period,
  href,
  badge,
  tone,
  kind,
  Icon,
}: {
  index: number;
  label: string;
  value: string;
  detail: string;
  period: string;
  href: string;
  badge: string;
  tone: Tone;
  kind: KpiKind;
  Icon: ComponentType<{ className?: string }>;
}) {
  return (
    <Link href={href} className={`dashboard-kpi-card dashboard-kpi-card--${kind} min-w-0`}>
      <p className="dashboard-kpi-card__label">
        <span className="dashboard-kpi-card__index" aria-hidden="true">
          {String(index).padStart(2, "0")}
        </span>
        {label}
      </p>
      <p className="dashboard-kpi-card__value">
        {value}
        <span className="dashboard-kpi-card__period">{period}</span>
      </p>
      <span className="dashboard-kpi-card__icon">
        <Icon className="h-5 w-5" />
      </span>
      <div className="dashboard-kpi-card__footer">
        <p className="dashboard-kpi-card__detail">{detail}</p>
        <StatusBadge tone={tone}>{badge}</StatusBadge>
      </div>
    </Link>
  );
}

function DashboardMasthead({
  today,
  toHandle,
  drafts,
  toPrepare,
  preparedQuantity,
}: {
  today: string;
  toHandle: number;
  drafts: number;
  toPrepare: number;
  preparedQuantity: number;
}) {
  return (
    <section aria-labelledby="dashboard-title" className="dashboard-masthead dashboard-reveal">
      <Image
        src="/images/production-hero.webp"
        alt=""
        fill
        priority
        sizes="(max-width: 767px) 100vw, 60vw"
        quality={90}
        className="dashboard-masthead__image"
      />
      <div className="dashboard-masthead__content">
        <p className="dashboard-masthead__date dashboard-reveal__item" style={{ animationDelay: "60ms" }}>
          {today} · Le service du jour
        </p>
        <p className="dashboard-masthead__eyebrow-line dashboard-reveal__item" style={{ animationDelay: "120ms" }}>
          <span className="dashboard-focus-pulse" aria-hidden="true" />
          À traiter maintenant
        </p>
        <div className="dashboard-masthead__focus dashboard-reveal__item" style={{ animationDelay: "180ms" }}>
          <span className="dashboard-masthead__focus-number">{toHandle}</span>
          <div className="dashboard-masthead__focus-copy">
            <h1 id="dashboard-title" className="dashboard-masthead__focus-title">
              commande{toHandle > 1 ? "s" : ""}
              <span>à traiter</span>
            </h1>
            <p className="dashboard-masthead__focus-detail">
              {drafts} brouillon{drafts > 1 ? "s" : ""} · {toPrepare} en préparation
            </p>
          </div>
        </div>
        <Link
          href="/commandes"
          className="dashboard-masthead__action dashboard-reveal__item"
          style={{ animationDelay: "320ms" }}
          aria-label="Voir les commandes à traiter"
        >
          Voir les commandes
          <ArrowRightIcon className="h-4 w-4" />
        </Link>
      </div>
      <div className="dashboard-masthead__aside dashboard-reveal__item" style={{ animationDelay: "360ms" }} aria-hidden="true">
        <p className="dashboard-masthead__aside-label">En cuisine</p>
        <p className="dashboard-masthead__aside-value">{preparedQuantity}</p>
        <p className="dashboard-masthead__aside-note">
          portion{preparedQuantity > 1 ? "s" : ""} préparée{preparedQuantity > 1 ? "s" : ""}
        </p>
      </div>
    </section>
  );
}

function RestaurantFeature() {
  return (
    <section className="dashboard-feature" aria-labelledby="dashboard-feature-title">
      <Image
        src="/images/chicken-braise-demo-plate.jpg"
        alt=""
        fill
        sizes="(max-width: 1279px) 100vw, 60vw"
        quality={75}
        className="dashboard-feature__image"
      />
      <div className="dashboard-feature__content">
        <p className="dashboard-feature__eyebrow">À la une · notre cuisine</p>
        <h2 id="dashboard-feature-title">Notre carte</h2>
        <Link href="/menu" className="dashboard-feature__link">
          Voir notre menu
          <ArrowRightIcon className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}

function ActionRow({
  icon,
  title,
  detail,
  badge,
  tone,
  featured = false,
  href,
}: {
  icon: ReactNode;
  title: string;
  detail: string;
  badge: string;
  tone: Tone;
  featured?: boolean;
  href?: string;
}) {
  const content = (
    <>
      <span className="dashboard-action-row__icon mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-inset text-forest-text">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold text-ink">{title}</span>
        <span className="mt-0.5 block text-xs text-ink-soft">{detail}</span>
      </span>
      <StatusBadge tone={tone}>{badge}</StatusBadge>
    </>
  );

  return (
    <li className={`dashboard-action-row border-b border-border py-3 last:border-0 last:pb-0 ${featured ? "dashboard-action-row--featured" : ""}`}>
      {href ? (
        <Link href={href} className="group flex items-start gap-3">
          {content}
        </Link>
      ) : (
        <div className="flex items-start gap-3">{content}</div>
      )}
    </li>
  );
}

function ProductionValue({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="px-3 py-3 first:pl-0">
      <p className="text-xs font-semibold uppercase tracking-micro text-ink-soft">{label}</p>
      <p className="mt-1 font-display text-2xl text-ink tabular-nums">{value}</p>
      {note ? <p className="mt-1 text-xs text-ink-soft">{note}</p> : null}
    </div>
  );
}

function FinanceRow({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border py-3 last:border-0 last:pb-0">
      <div>
        <p className="text-sm font-semibold text-ink">{label}</p>
        <p className="text-xs text-ink-soft">{hint}</p>
      </div>
      <p className="font-display text-lg text-ink tabular-nums">{value}</p>
    </div>
  );
}

export function DashboardOverview() {
  const drafts = useLocalDrafts();
  const { payments: localPayments } = useLocalPayments();
  const productionState = useLocalProductionState();
  const localDeliveries = useLocalDeliveries();
  const inventory = useLocalInventory();
  const cashSessions = useLocalCashSessions();
  const activity = useLocalActivity().slice(0, 4);

  const orders = useMemo(() => [...drafts, ...demoOrders], [drafts]);
  const payments = useMemo(() => [...localPayments, ...demoPayments], [localPayments]);
  const deliveries = useMemo(
    () => [...localDeliveries, ...demoDeliveries],
    [localDeliveries],
  );

  const snapshot = useMemo(
    () =>
      buildDashboardSnapshot({
        orders,
        payments,
        productionPlans: productionState.plans,
        productionRecords: productionState.records,
        deliveries,
        inventory,
        cashSessions,
      }),
    [orders, payments, productionState, deliveries, inventory, cashSessions],
  );

  const today = new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Africa/Porto-Novo",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  const registeredCents = snapshot.payments.registeredCents;
  const confirmedShare =
    registeredCents === 0
      ? 0
      : (snapshot.payments.confirmedCents / registeredCents) * 100;
  const pendingShare = registeredCents === 0 ? 0 : 100 - confirmedShare;
  const percent = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });
  const formatPercent = (share: number) => `${percent.format(share)} %`;
  const formatFrancs = (amount: number) => formatAmount(amount, "XOF");
  const hasDangerAlert = snapshot.alerts.some((alert) => alert.tone === "danger");
  const latestDeliveries = deliveries.slice(0, 3);

  return (
    <div className="dashboard-layout">
      <DashboardMasthead
        today={today}
        toHandle={snapshot.orders.toHandle}
        drafts={snapshot.orders.drafts}
        toPrepare={snapshot.orders.toPrepare}
        preparedQuantity={snapshot.production.preparedQuantity}
      />

      <div className="dashboard-demo-note dashboard-reveal__item flex flex-wrap items-center gap-2" style={{ animationDelay: "420ms" }}>
        <DemoNote />
        <span className="text-xs text-ink-soft">
          Chiffres lus sur cet appareil, exemples de démonstration inclus.
        </span>
      </div>

      <section aria-labelledby="kpi-title" className="dashboard-reveal__item" style={{ animationDelay: "480ms" }}>
        <h2 id="kpi-title" className="sr-only">Le service, en un regard</h2>
        <div className="dashboard-kpi-grid grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            index={1}
            period="Toutes périodes · appareil"
            href="/commandes"
            label="Commandes à traiter"
            value={String(snapshot.orders.toHandle)}
            detail={`${plural(snapshot.orders.drafts, "brouillon")} · ${snapshot.orders.toPrepare} à préparer`}
            badge="À traiter"
            tone="warning"
            kind="orders"
            Icon={OrdersIcon}
          />
          <KpiCard
            index={2}
            period="Toutes périodes · appareil"
            href="/production"
            label="Portions préparées"
            value={String(snapshot.production.preparedQuantity)}
            detail={`${snapshot.production.remainingQuantity} restantes · ${snapshot.production.lostQuantity} perdues`}
            badge="Cuisine"
            tone="sage"
            kind="production"
            Icon={ProductionIcon}
          />
          <KpiCard
            index={3}
            period="Toutes périodes · appareil"
            href="/finances"
            label="Encaissements confirmés"
            value={formatFrancs(snapshot.payments.confirmedCents)}
            detail={`${formatFrancs(snapshot.payments.pendingCents)} en attente`}
            badge="Confirmé"
            tone="success"
            kind="payments"
            Icon={FinanceIcon}
          />
          <KpiCard
            index={4}
            period="Toutes périodes · appareil"
            href="/rapports"
            label="Alertes"
            value={String(snapshot.alerts.length)}
            detail={snapshot.alerts[0]?.label ?? "Rien à signaler"}
            badge="À voir"
            tone={hasDangerAlert ? "danger" : snapshot.alerts.length > 0 ? "warning" : "success"}
            kind="alerts"
            Icon={AlertIcon}
          />
        </div>
      </section>

      <div className="dashboard-panels dashboard-panels--primary">
        <Card variant="editorial" className="dashboard-panel dashboard-finance-panel">
          <CardHeader
            title="Résumé financier simple"
            description="Encaissements confirmés et en attente, séparés."
            action={<Link href="/rapports/financier" className="dashboard-panel__more">Voir le rapport <ArrowRightIcon className="h-3.5 w-3.5" /></Link>}
          />
          <CardContent className="dashboard-finance">
            <div className="dashboard-finance__headline">
              <div>
                <span>Encaissements enregistrés</span>
                <strong>{formatFrancs(registeredCents)}</strong>
              </div>
              <span className="dashboard-finance__seal"><FinanceIcon className="h-5 w-5" /></span>
            </div>
            {registeredCents === 0 ? (
              <p className="rounded-2xl bg-inset px-4 py-3 text-xs leading-5 text-ink-soft">
                Aucun encaissement enregistré sur cet appareil. Les montants apparaîtront ici
                après un paiement de caisse ou une confirmation prestataire.
              </p>
            ) : (
              <>
                <div
                  className="dashboard-finance__meter"
                  role="img"
                  aria-label={`${formatFrancs(snapshot.payments.confirmedCents)} confirmés (${formatPercent(confirmedShare)}) et ${formatFrancs(snapshot.payments.pendingCents)} en attente (${formatPercent(pendingShare)}) sur ${formatFrancs(registeredCents)} enregistrés.`}
                >
                  <span
                    className="dashboard-finance__meter-confirmed"
                    style={{ width: `${confirmedShare}%` }}
                  />
                  <span className="dashboard-finance__meter-pending" />
                </div>
                <div className="dashboard-finance__legend" aria-hidden="true">
                  <span className="dashboard-finance__legend-item dashboard-finance__legend-item--confirmed">
                    <span />
                    Confirmés <strong>{formatPercent(confirmedShare)}</strong>
                  </span>
                  <span className="dashboard-finance__legend-item dashboard-finance__legend-item--pending">
                    <span />
                    En attente <strong>{formatPercent(pendingShare)}</strong>
                  </span>
                </div>
              </>
            )}
            <div className="dashboard-finance__rows">
              <FinanceRow
                label="Encaissements confirmés"
                value={formatFrancs(snapshot.payments.confirmedCents)}
                hint="Caisse vérifiée ou prestataire confirmé"
              />
              <FinanceRow
                label="En attente de confirmation"
                value={formatFrancs(snapshot.payments.pendingCents)}
                hint="Aucun paiement électronique n'est marqué payé ici"
              />
              {snapshot.payments.failedCents > 0 ? (
                <FinanceRow
                  label="Paiements échoués"
                  value={formatFrancs(snapshot.payments.failedCents)}
                  hint="Conservés pour la trace, jamais comptés comme encaissés"
                />
              ) : null}
            </div>
          </CardContent>
        </Card>

        <Card variant="editorial" className="dashboard-panel dashboard-actions-panel">
          <CardHeader
            title="Le prochain mouvement"
            description="Les actions utiles à traiter pendant le service."
            action={<StatusBadge tone="lavender"><SparkIcon className="h-3.5 w-3.5" /> Priorité</StatusBadge>}
          />
          <CardContent>
            <ul>
              {snapshot.actions.map((action) => {
                const Icon = actionIcons[action.icon];
                return (
                  <ActionRow
                    key={action.id}
                    icon={<Icon className="h-5 w-5" />}
                    title={action.label}
                    detail={action.detail}
                    badge={action.badge}
                    tone={action.tone}
                    featured={action.featured}
                    href={action.href}
                  />
                );
              })}
            </ul>

            <div className="mt-4 border-t border-border pt-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-ink-soft">
                  Dernières actions
                </p>
                <Link
                  href="/parametres/journal"
                  className="text-xs font-semibold text-brand hover:underline"
                >
                  Journal
                </Link>
              </div>
              {activity.length === 0 ? (
                <p className="mt-2 text-xs leading-5 text-ink-soft">
                  Aucune action enregistrée sur cet appareil pour l&apos;instant.
                </p>
              ) : (
                <ul className="mt-2 space-y-2">
                  {activity.map((entry) => (
                    <li key={entry.id} className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-[0.35rem] border border-border bg-surface text-brand">
                        <SparkIcon className="h-3 w-3" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="truncate text-xs font-bold text-ink">{entry.action}</span>
                          <time
                            dateTime={entry.at}
                            className="shrink-0 text-[0.6rem] font-semibold uppercase tracking-micro text-ink-soft"
                          >
                            {formatRelativeTime(entry.at)}
                          </time>
                        </span>
                        <span className="mt-0.5 block truncate text-[0.68rem] text-ink-soft">
                          {entry.actor} · {entry.detail}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="dashboard-panels dashboard-panels--feature">
        <RestaurantFeature />
        <Card variant="editorial" className="dashboard-panel dashboard-alert-panel">
          <CardHeader
            title="Points de vigilance"
            description="Alertes réelles, à examiner avant le prochain service."
            action={<Link href="/rapports" className="dashboard-panel__more">Voir tout <ArrowRightIcon className="h-3.5 w-3.5" /></Link>}
          />
          <CardContent>
            {snapshot.alerts.length === 0 ? (
              <p className="rounded-2xl bg-inset px-4 py-3 text-sm text-ink-soft">
                Aucun écart détecté sur cet appareil. Cette lecture ne remplace pas un contrôle
                de caisse ou d&apos;inventaire.
              </p>
            ) : (
              <ul>
                {snapshot.alerts.map((alert) => (
                  <ActionRow
                    key={alert.id}
                    icon={<AlertIcon className="h-5 w-5" />}
                    title={alert.label}
                    detail={alert.detail}
                    badge={alert.tone === "danger" ? "Urgent" : "À suivre"}
                    tone={alert.tone === "danger" ? "danger" : "warning"}
                    href={alert.href}
                  />
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="dashboard-panels dashboard-panels--secondary">
        <Card variant="editorial" className="dashboard-panel">
          <CardHeader
            title="Résumé production"
            description="Saisies du jour, distinctes des ventes."
          />
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 divide-x divide-y divide-border/70 border-y border-border/70">
              <ProductionValue label="Prévu" value={String(snapshot.production.plannedQuantity)} />
              <ProductionValue label="Préparé" value={String(snapshot.production.preparedQuantity)} />
              <ProductionValue label="Invendu suivi" value={String(snapshot.production.remainingQuantity)} />
              <ProductionValue
                label="Restant"
                value={String(snapshot.production.remainingQuantity + snapshot.production.lostQuantity)}
                note="Décision à prendre"
              />
            </div>
            <p className="rounded-2xl bg-inset px-4 py-3 text-xs leading-5 text-ink-soft">
              Aucune revente automatique n&apos;est proposée : l&apos;invendu reste sous votre responsabilité.
            </p>
          </CardContent>
        </Card>

        <Card variant="editorial" className="dashboard-panel">
          <CardHeader
            title="Livraisons sur cet appareil"
            description="Tournées enregistrées et créneaux à confirmer."
            action={<StatusBadge tone="sage"><ClockIcon className="h-3.5 w-3.5" /> {plural(deliveries.length, "prévue", "prévues")}</StatusBadge>}
          />
          <CardContent>
            {latestDeliveries.length === 0 ? (
              <p className="rounded-2xl bg-inset px-4 py-3 text-sm text-ink-soft">
                Aucune livraison enregistrée.{" "}
                <Link href="/livraisons/nouvelle" className="font-semibold text-brand hover:underline">
                  Préparer une tournée
                </Link>
                .
              </p>
            ) : (
              <ul>
                {latestDeliveries.map((delivery) => (
                  <ActionRow
                    key={delivery.id}
                    icon={<DeliveryIcon className="h-5 w-5" />}
                    title={delivery.customerLabel || delivery.orderLabel}
                    detail={`${delivery.slotLabel || "Créneau à confirmer"} · ${delivery.address || "Adresse à compléter"}`}
                    badge={deliveryStatusLabel(delivery.status)}
                    tone={deliveryStatusTone(delivery.status)}
                    href={`/livraisons/${delivery.id}`}
                  />
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
