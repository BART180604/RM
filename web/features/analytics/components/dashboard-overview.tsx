import type { ComponentType, ReactNode } from "react";
import { Button, Card, CardContent, CardHeader, DemoNote, PageHeader, StatusBadge } from "@/shared/components/ui";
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
}: {
  label: string;
  value: string;
  detail: string;
  badge: string;
  tone: Tone;
  Icon: ComponentType<{ className?: string }>;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-ink-soft">{label}</p>
          <p className="mt-2 font-display text-3xl text-ink tabular-nums">{value}</p>
        </div>
        <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sage-pale text-forest">
          <Icon className="h-5 w-5" />
        </span>
      </div>
      <p className="mt-3 text-sm text-ink-soft">{detail}</p>
      <div className="mt-4">
        <StatusBadge tone={tone}>{badge}</StatusBadge>
      </div>
    </Card>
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
      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-surface-muted text-forest">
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
    <div className="rounded-2xl border border-border bg-canvas px-4 py-3">
      <p className="text-xs font-semibold uppercase tracking-[0.1em] text-ink-soft">{label}</p>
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
    <div className="space-y-7">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <PageHeader
          eyebrow="Vue d'ensemble"
          title="Bonjour, l'essentiel est là."
          description={today}
        />
        <div className="hidden lg:block">
          <Button
            variant="terracotta"
            size="lg"
            disabled
            title="Disponible au lot commandes"
            className="shadow-float"
          >
            <PlusIcon className="h-5 w-5" />
            Nouvelle commande
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <DemoNote />
        <span className="text-xs text-ink-soft">Aperçu local : aucune opération n’est confirmée ici.</span>
      </div>

      <section aria-labelledby="kpi-title">
        <h2 id="kpi-title" className="sr-only">
          Indicateurs du jour
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            label="Commandes à traiter"
            value="4"
            detail="2 nouvelles · 2 à confirmer"
            badge="À traiter"
            tone="warning"
            Icon={OrdersIcon}
          />
          <KpiCard
            label="En préparation"
            value="3"
            detail="1 plat prioritaire"
            badge="En cours"
            tone="sage"
            Icon={ProductionIcon}
          />
          <KpiCard
            label="Encaissements confirmés"
            value="62 500 F"
            detail="Caisse et mobile money vérifiés"
            badge="Confirmé"
            tone="success"
            Icon={FinanceIcon}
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
        <Card>
          <CardHeader
            title="À faire maintenant"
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

        <Card>
          <CardHeader
            title="Résumé production"
            description="Saisies indicatives du jour, distinctes des ventes."
          />
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <ProductionValue label="Prévu" value="24" />
              <ProductionValue label="Préparé" value="22" />
              <ProductionValue label="Vendu" value="18" />
              <ProductionValue label="Restant" value="4" note="Décision à prendre" />
            </div>
            <p className="rounded-2xl bg-surface-muted px-4 py-3 text-xs leading-5 text-ink-soft">
              Aucune revente automatique n’est proposée : l’invendu reste sous votre responsabilité.
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card>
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

        <Card>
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
              hint="Montants vérifiés côté serveur ou en caisse"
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
