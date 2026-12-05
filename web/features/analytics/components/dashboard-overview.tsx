import Link from "next/link";
import type { ComponentType, ReactNode } from "react";
import { Card, CardContent, CardHeader, DemoNote, FoodFrame, PageHeader, StatusBadge } from "@/shared/components/ui";
import {
  AlertIcon,
  CheckIcon,
  ClockIcon,
  DeliveryIcon,
  FinanceIcon,
  OrdersIcon,
  PlusIcon,
  ProductionIcon,
  SparkIcon,
} from "@/shared/components/icons";

type Tone = "neutral" | "success" | "warning" | "danger" | "sage" | "lavender";

function KpiCard({
  label,
  value,
  detail,
  badge,
  tone,
  Icon,
  className,
}: {
  label: string;
  value: string;
  detail: string;
  badge: string;
  tone: Tone;
  Icon: ComponentType<{ className?: string }>;
  className?: string;
}) {
  return (
    <div className={`min-w-0 px-3 py-4 sm:px-4 ${className ?? ""}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-micro text-ink-soft">{label}</p>
          <p className="mt-2 font-display text-2xl text-ink tabular-nums sm:text-3xl">{value}</p>
        </div>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-inset text-forest sm:h-10 sm:w-10">
          <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
        </span>
      </div>
      <p className="mt-2 text-xs leading-5 text-ink-soft sm:mt-3 sm:text-sm">{detail}</p>
      <div className="mt-3">
        <StatusBadge tone={tone}>{badge}</StatusBadge>
      </div>
    </div>
  );
}

function FeaturedDish() {
  return (
    <section
      aria-labelledby="featured-dish-title"
      className="dashboard-hero full-bleed relative overflow-hidden"
    >
      <span className="dashboard-hero__veil" aria-hidden="true" />
      <div className="dashboard-hero__grid mx-auto grid max-w-7xl items-center gap-6 px-4 py-7 sm:px-6 sm:py-9 lg:grid-cols-[0.95fr_1.05fr] lg:px-8 lg:py-6">
        <div className="dashboard-hero__copy relative z-10 py-2 lg:py-7">
          <p className="eyebrow text-sun-soft">À la une · notre cuisine</p>
          <h2
            id="featured-dish-title"
            className="mt-3 max-w-lg font-display text-3xl leading-tight text-surface sm:text-4xl"
          >
            Le goût du jour,
            <br />
            <span className="italic text-sun-soft">au cœur de la maison.</span>
          </h2>
          <p className="mt-4 max-w-md text-sm leading-6 text-surface/80">
            Une cuisine généreuse, des ingrédients choisis avec soin, le plaisir de partager.
          </p>
          <span className="mt-5 inline-flex items-center gap-2 text-xs font-semibold text-surface/80">
            <span className="h-2 w-2 rounded-full bg-sun-soft" aria-hidden="true" />
            Photographie culinaire
          </span>
        </div>

        <div className="dashboard-hero__art">
          <FoodFrame
            src="/images/production-hero.webp"
            sizes="(max-width: 1023px) 92vw, 42vw"
            shape="blend"
            preload
            quality={90}
            onDark
            className="relative h-full min-w-0 w-full flex-1"
          />
        </div>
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
}: {
  icon: ReactNode;
  title: string;
  detail: string;
  badge: string;
  tone: Tone;
}) {
  return (
    <li className="flex items-start gap-3 border-b border-border py-3 last:border-0 last:pb-0">
      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-inset text-forest">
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <PageHeader
          eyebrow={`Le service du jour · ${today}`}
          title="La maison est en mouvement."
          description="Voici le rythme de votre service, aujourd’hui."
        />
        <div>
          <Link
            href="/commandes/nouvelle"
            className="inline-flex min-h-12 items-center gap-2 rounded-pill bg-brand px-6 py-3 text-sm font-semibold text-white shadow-float transition-[transform,background-color,box-shadow] duration-ui hover:-translate-y-0.5 hover:bg-brand-strong hover:shadow-lift active:scale-[0.985] sm:text-base"
          >
            <PlusIcon className="h-5 w-5" />
            Nouvelle commande
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <DemoNote />
        <span className="text-xs text-ink-soft">
          Repères indicatifs · aucune opération n’est confirmée par le service.
        </span>
      </div>

      <FeaturedDish />

      <section aria-labelledby="kpi-title">
          <h2 id="kpi-title" className="mb-3 font-display text-2xl text-ink sm:text-3xl">
          Le service, en un regard
        </h2>
        <div className="grid grid-cols-2 border-y border-border/70 xl:grid-cols-4">
          <KpiCard
            label="Commandes à traiter"
            value="4"
            detail="2 nouvelles · 2 à confirmer"
            badge="À traiter"
            tone="warning"
            Icon={OrdersIcon}
            className="border-b border-r border-border/70 pl-0 xl:border-b-0"
          />
          <KpiCard
            label="En préparation"
            value="3"
            detail="1 plat prioritaire"
            badge="En cours"
            tone="sage"
            Icon={ProductionIcon}
            className="border-b border-border/70 xl:border-b-0 xl:border-r"
          />
          <KpiCard
            label="Encaissements confirmés"
            value="62 500 F"
            detail="Caisse et mobile money vérifiés"
            badge="Confirmé"
            tone="success"
            Icon={FinanceIcon}
            className="border-r border-border/70 pl-0"
          />
          <KpiCard
            label="Alertes"
            value="2"
            detail="1 rupture · 1 livraison à risque"
            badge="À voir"
            tone="danger"
            Icon={AlertIcon}
          />
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <Card variant="editorial">
          <CardHeader
            title="Le prochain mouvement"
            description="Les actions les plus utiles pour éviter une attente en cuisine ou en livraison."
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

        <Card variant="editorial">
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
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card variant="editorial">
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

        <Card variant="editorial">
          <CardHeader
            title="Résumé financier simple"
            description="Ventes, encaissements et attente sont affichés séparément."
            action={<StatusBadge tone="success"><CheckIcon className="h-3.5 w-3.5" /> Confirmé</StatusBadge>}
          />
          <CardContent>
            <FinanceRow
              label="Ventes enregistrées"
              value="78 000 F"
              hint="Montant des commandes enregistrées"
            />
            <FinanceRow
              label="Encaissements confirmés"
              value="62 500 F"
              hint="Montants vérifiés dans la version en ligne ou en caisse"
            />
            <FinanceRow
              label="En attente de confirmation"
              value="15 500 F"
              hint="Aucun paiement électronique n'est marqué payé ici"
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
