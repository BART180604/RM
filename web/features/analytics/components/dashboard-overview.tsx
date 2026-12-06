import Link from "next/link";
import Image from "next/image";
import type { ComponentType, ReactNode } from "react";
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

type Tone = "neutral" | "success" | "warning" | "danger" | "sage" | "lavender";
type KpiKind = "orders" | "production" | "payments" | "alerts";

function KpiCard({
  label,
  value,
  detail,
  badge,
  tone,
  kind,
  Icon,
}: {
  label: string;
  value: string;
  detail: string;
  badge: string;
  tone: Tone;
  kind: KpiKind;
  Icon: ComponentType<{ className?: string }>;
}) {
  return (
    <article className={`dashboard-kpi-card dashboard-kpi-card--${kind} min-w-0`}>
      <p className="dashboard-kpi-card__label">{label}</p>
      <p className="dashboard-kpi-card__value">{value}</p>
      <span className="dashboard-kpi-card__icon">
        <Icon className="h-5 w-5" />
      </span>
      <div className="dashboard-kpi-card__footer">
        <p className="dashboard-kpi-card__detail">{detail}</p>
        <StatusBadge tone={tone}>{badge}</StatusBadge>
      </div>
    </article>
  );
}

function DashboardMasthead({ today }: { today: string }) {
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
          <span className="dashboard-masthead__focus-number">4</span>
          <div className="dashboard-masthead__focus-copy">
            <h1 id="dashboard-title" className="dashboard-masthead__focus-title">
              commandes
              <span>à traiter</span>
            </h1>
            <p className="dashboard-masthead__focus-detail">2 nouvelles · 2 à confirmer</p>
          </div>
        </div>
        <p className="dashboard-masthead__support dashboard-reveal__item" style={{ animationDelay: "260ms" }}>
          Le reste du service est sous contrôle.
        </p>
        <Link
          href="/commandes"
          className="dashboard-masthead__action dashboard-reveal__item"
          style={{ animationDelay: "320ms" }}
          aria-label="Voir les 4 commandes à traiter"
        >
          Voir les commandes
          <ArrowRightIcon className="h-4 w-4" />
        </Link>
      </div>
      <div className="dashboard-masthead__aside dashboard-reveal__item" style={{ animationDelay: "360ms" }} aria-hidden="true">
        <p className="dashboard-masthead__aside-label">En cuisine</p>
        <p className="dashboard-masthead__aside-value">3</p>
        <p className="dashboard-masthead__aside-note">plats en préparation</p>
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
        <h2 id="dashboard-feature-title">
          Une cuisine d’exception,
          <br />
          <span>une expérience inoubliable.</span>
        </h2>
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
}: {
  icon: ReactNode;
  title: string;
  detail: string;
  badge: string;
  tone: Tone;
  featured?: boolean;
}) {
  return (
    <li className={`dashboard-action-row flex items-start gap-3 border-b border-border py-3 last:border-0 last:pb-0 ${featured ? "dashboard-action-row--featured" : ""}`}>
      <span className="dashboard-action-row__icon mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-inset text-forest">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-ink">{title}</p>
        <p className="mt-0.5 text-xs text-ink-soft">{detail}</p>
      </div>
      <StatusBadge tone={tone}>{badge}</StatusBadge>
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
  const today = new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Africa/Porto-Novo",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
  const confirmedAmount = 62_500;
  const pendingAmount = 15_500;
  const registeredSales = confirmedAmount + pendingAmount;
  const confirmedShare = (confirmedAmount / registeredSales) * 100;
  const pendingShare = 100 - confirmedShare;
  const francs = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });
  const percent = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });
  const formatFrancs = (amount: number) => `${francs.format(amount)} F`;
  const formatPercent = (share: number) => `${percent.format(share)} %`;

  return (
    <div className="dashboard-layout">
      <DashboardMasthead today={today} />

      <div className="dashboard-demo-note dashboard-reveal__item flex flex-wrap items-center gap-2" style={{ animationDelay: "420ms" }}>
        <DemoNote />
        <span className="text-xs text-ink-soft">
          Repères indicatifs · aucune opération n’est confirmée par le service.
        </span>
      </div>

      <section aria-labelledby="kpi-title" className="dashboard-reveal__item" style={{ animationDelay: "480ms" }}>
        <h2 id="kpi-title" className="sr-only">Le service, en un regard</h2>
        <div className="dashboard-kpi-grid grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            label="Commandes à traiter"
            value="4"
            detail="2 nouvelles · 2 à confirmer"
            badge="À traiter"
            tone="warning"
            kind="orders"
            Icon={OrdersIcon}
          />
          <KpiCard
            label="En préparation"
            value="3"
            detail="1 plat prioritaire"
            badge="En cours"
            tone="sage"
            kind="production"
            Icon={ProductionIcon}
          />
          <KpiCard
            label="Encaissements confirmés"
            value={formatFrancs(confirmedAmount)}
            detail="Caisse et mobile money vérifiés"
            badge="Confirmé"
            tone="success"
            kind="payments"
            Icon={FinanceIcon}
          />
          <KpiCard
            label="Alertes"
            value="2"
            detail="1 rupture · 1 livraison à risque"
            badge="À voir"
            tone="danger"
            kind="alerts"
            Icon={AlertIcon}
          />
        </div>
      </section>

      <div className="dashboard-panels dashboard-panels--primary">
        <Card variant="editorial" className="dashboard-panel dashboard-finance-panel">
          <CardHeader
            title="Résumé financier simple"
            description="Ventes, encaissements et attente affichés séparément."
            action={<Link href="/rapports/financier" className="dashboard-panel__more">Voir le rapport <ArrowRightIcon className="h-3.5 w-3.5" /></Link>}
          />
          <CardContent className="dashboard-finance">
            <div className="dashboard-finance__headline">
              <div>
                <span>Ventes enregistrées</span>
                <strong>{formatFrancs(registeredSales)}</strong>
              </div>
              <span className="dashboard-finance__seal"><FinanceIcon className="h-5 w-5" /></span>
            </div>
            <div
              className="dashboard-finance__meter"
              role="img"
              aria-label={`${formatFrancs(confirmedAmount)} confirmés (${formatPercent(confirmedShare)}) et ${formatFrancs(pendingAmount)} en attente (${formatPercent(pendingShare)}) sur ${formatFrancs(registeredSales)} enregistrés.`}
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
            <div className="dashboard-finance__rows">
              <FinanceRow
                label="Encaissements confirmés"
                value={formatFrancs(confirmedAmount)}
                hint="Montants vérifiés dans la version en ligne ou en caisse"
              />
              <FinanceRow
                label="En attente de confirmation"
                value={formatFrancs(pendingAmount)}
                hint="Aucun paiement électronique n'est marqué payé ici"
              />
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
              <ActionRow
                icon={<OrdersIcon className="h-5 w-5" />}
                title="Confirmer 2 commandes"
                detail="Personnalisations reçues il y a 8 min"
                badge="8 min"
                tone="warning"
                featured
              />
              <ActionRow
                icon={<ProductionIcon className="h-5 w-5" />}
                title="Lancer le plat prioritaire"
                detail="3 portions prévues, 1 portion déjà préparée"
                badge="Cuisine"
                tone="sage"
              />
              <ActionRow
                icon={<DeliveryIcon className="h-5 w-5" />}
                title="Préparer une tournée"
                detail="2 livraisons vers des lieux de travail"
                badge="11 h 30"
                tone="neutral"
              />
            </ul>
          </CardContent>
        </Card>
      </div>

      <div className="dashboard-panels dashboard-panels--feature">
        <RestaurantFeature />
        <Card variant="editorial" className="dashboard-panel dashboard-alert-panel">
          <CardHeader
            title="Points de vigilance"
            description="Alertes à examiner avant le prochain service."
            action={<Link href="/stocks" className="dashboard-panel__more">Voir tout <ArrowRightIcon className="h-3.5 w-3.5" /></Link>}
          />
          <CardContent>
            <ul>
              <ActionRow
                icon={<AlertIcon className="h-5 w-5" />}
                title="Rupture de stock signalée"
                detail="Vérifier la disponibilité des ingrédients"
                badge="Urgent"
                tone="danger"
              />
              <ActionRow
                icon={<DeliveryIcon className="h-5 w-5" />}
                title="Livraison à surveiller"
                detail="Vérifier le créneau avec l’équipe"
                badge="À suivre"
                tone="warning"
              />
            </ul>
          </CardContent>
        </Card>
      </div>

      <div className="dashboard-panels dashboard-panels--secondary">
        <Card variant="editorial" className="dashboard-panel">
          <CardHeader
            title="Résumé production"
            description="Saisies indicatives du jour, distinctes des ventes."
          />
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 divide-x divide-y divide-border/70 border-y border-border/70">
              <ProductionValue label="Prévu" value="24" />
              <ProductionValue label="Préparé" value="22" />
              <ProductionValue label="Vendu" value="18" />
              <ProductionValue label="Restant" value="4" note="Décision à prendre" />
            </div>
            <p className="rounded-2xl bg-inset px-4 py-3 text-xs leading-5 text-ink-soft">
              Aucune revente automatique n’est proposée : l’invendu reste sous votre responsabilité.
            </p>
          </CardContent>
        </Card>

        <Card variant="editorial" className="dashboard-panel">
          <CardHeader
            title="Livraisons du jour"
            description="Destinations professionnelles et créneaux à confirmer."
            action={<StatusBadge tone="sage"><ClockIcon className="h-3.5 w-3.5" /> 2 prévues</StatusBadge>}
          />
          <CardContent>
            <ul>
              <ActionRow
                icon={<DeliveryIcon className="h-5 w-5" />}
                title="Port de Cotonou"
                detail="Créneau 11 h 30 · 3 repas"
                badge="À préparer"
                tone="warning"
              />
              <ActionRow
                icon={<DeliveryIcon className="h-5 w-5" />}
                title="CNSS"
                detail="Créneau 12 h 15 · 2 repas"
                badge="En route"
                tone="sage"
              />
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
