import { FoodFrame, StatusBadge } from "@/shared/components/ui";
import { formatServiceDay } from "../services/production-labels";

type ProductionHeroProps = {
  serviceDate: string;
  planCount: number;
  targetQuantity: number;
  preparedQuantity: number;
  suggestedQuantity: number;
};

function HeroMetric({ label, value, hint }: { label: string; value: number; hint: string }) {
  return (
    <div>
      <dt className="eyebrow text-sage-pale">{label}</dt>
      <dd className="mt-1 font-display text-3xl leading-none text-surface tabular-nums sm:text-4xl">{value}</dd>
      <p className="mt-1 text-xs text-white/80">{hint}</p>
    </div>
  );
}

export function ProductionHero({
  serviceDate,
  planCount,
  targetQuantity,
  preparedQuantity,
  suggestedQuantity,
}: ProductionHeroProps) {
  return (
    <section
      aria-labelledby="production-hero-title"
      className="texture-grain relative overflow-hidden rounded-card bg-forest-strong shadow-lift production-hero--atelier"
    >
      <div className="grid lg:grid-cols-[minmax(0,1.04fr)_minmax(0,0.96fr)]">
        <div className="relative z-10 flex flex-col gap-6 p-6 sm:p-8 lg:p-10">
          <p className="eyebrow text-sage-pale page-reveal__item" style={{ animationDelay: "60ms" }}>Atelier du jour · PROD-01</p>
          <div>
            <h1
              id="production-hero-title"
              className="max-w-xl font-display text-4xl leading-[1.02] tracking-[-0.02em] text-surface sm:text-5xl lg:text-6xl page-reveal__item"
              style={{ animationDelay: "130ms" }}
            >
              Ce qui mijote aujourd’hui.
            </h1>
            <p className="mt-4 max-w-lg text-sm leading-6 text-white/80 sm:text-base page-reveal__item" style={{ animationDelay: "200ms" }}>
              {formatServiceDay(serviceDate)} · les quantités à préparer, les commandes sources et ce qui reste à
              statuer, au même endroit.
            </p>
          </div>

          <dl className="grid grid-cols-3 gap-3 border-t border-white/15 pt-5 page-reveal__item" style={{ animationDelay: "280ms" }}>
            <HeroMetric label="Prévu" value={targetQuantity} hint="parts" />
            <HeroMetric label="Préparé" value={preparedQuantity} hint="parts" />
            <HeroMetric label="Suggestion" value={suggestedQuantity} hint="à valider" />
          </dl>

          <div className="flex flex-wrap gap-2 page-reveal__item" style={{ animationDelay: "340ms" }}>
            <StatusBadge tone="sage">{planCount} ligne{planCount > 1 ? "s" : ""} de production</StatusBadge>
            <StatusBadge tone="lavender">Aucune perte automatique</StatusBadge>
          </div>
        </div>

        <div className="relative flex min-h-[18rem] lg:min-h-full page-reveal__image">
          <FoodFrame
            src="/images/production-hero.webp"
            alt="Plats en préparation dans une cuisine de restaurant"
            sizes="(max-width: 1024px) 100vw, 46vw"
            preload
            onDark
            className="w-full"
            caption="Photo : HamZa NOUASRIA / Unsplash · illustration"
          />
        </div>
      </div>
    </section>
  );
}
