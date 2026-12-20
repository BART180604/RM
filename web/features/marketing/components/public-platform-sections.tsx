import Link from "next/link";
import { ArrowRightIcon, CheckIcon } from "@/shared/components/icons";
import { PublicFeatureBand } from "./public-feature-band";
import { PublicManifesto } from "./public-manifesto";
import { PublicOriginStory } from "./public-origin-story";
import { FoodFrame, LedgerSection } from "@/shared/components/ui";
import {
  publicBuilderPoints,
  publicEntryLinks,
  publicFaqItems,
  publicProblems,
  publicProfiles,
  publicSolutions,
} from "../services/public-content";

export function PublicProblems() {
  return (
    <>
      <PublicManifesto href={publicEntryLinks.capabilities} />
      <PublicFeatureBand />
      <PublicOriginStory />
      <LedgerSection
        eyebrow="Le quotidien"
        title="Ce qui coince dans un service."
        description="Des problèmes connus de tous les restaurateurs, pas des slogans."
      >
        <ul className="grid gap-4 sm:grid-cols-2">
          {publicProblems.map((problem) => (
            <li key={problem.id} className="border-l-[3px] border-brand bg-surface p-4">
              <p className="text-sm font-bold text-ink">{problem.title}</p>
              <p className="mt-1 text-sm leading-6 text-ink-soft">{problem.detail}</p>
            </li>
          ))}
        </ul>
      </LedgerSection>
    </>
  );
}

export function PublicSolutions() {
  return (
    <LedgerSection
      eyebrow="La réponse"
      title="Ce que Mijora fait autrement."
      description="Quatre choix tenus, pas une promesse de tout automatiser."
    >
      <ul className="grid gap-4 sm:grid-cols-2">
        {publicSolutions.map((solution, index) => (
          <li key={solution.id} className="service-card p-5">
            <p className="font-display text-3xl leading-none text-brand tabular-nums">
              {String(index + 1).padStart(2, "0")}
            </p>
            <h3 className="mt-2 font-display text-2xl leading-tight text-ink">{solution.title}</h3>
            <p className="mt-2 text-sm leading-6 text-ink-soft">{solution.detail}</p>
          </li>
        ))}
      </ul>
    </LedgerSection>
  );
}

export function PublicProfiles() {
  return (
    <LedgerSection
      eyebrow="Pour qui"
      title="Chaque maison a son rythme."
      description="Le même moteur, des configurations différentes : salle, maquis, chef indépendant, à emporter."
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {publicProfiles.map((profile) => (
          <article key={profile.id} className="border-t-[3px] border-ink pt-4">
            <h3 className="font-display text-2xl leading-tight text-ink">{profile.label}</h3>
            <p className="mt-2 text-sm leading-6 text-ink-soft">{profile.detail}</p>
          </article>
        ))}
      </div>
    </LedgerSection>
  );
}

export function PublicDemo() {
  return (
    <LedgerSection
      eyebrow="Démonstration"
      title="Parcourir avant de décider."
      description="L'espace d'aperçu ouvre les écrans de gestion sans compte. Les exemples sont signalés et les saisies restent sur l'appareil."
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.7fr)] lg:items-center">
        <FoodFrame
          src="/images/auth-hero.webp"
          alt="Illustration d'une cuisine de restaurant en service"
          sizes="(max-width: 1024px) 90vw, 40vw"
          shape="arch"
          className="h-64 sm:h-72"
        />
        <div>
          <ol className="space-y-3 text-sm leading-6 text-ink-soft">
            <li className="flex gap-3">
              <span className="font-display text-xl text-brand tabular-nums">01</span>
              Ouvrez l&apos;espace d&apos;aperçu depuis la page de connexion.
            </li>
            <li className="flex gap-3">
              <span className="font-display text-xl text-brand tabular-nums">02</span>
              Parcourez commandes, carte, production, caisse et le site public.
            </li>
            <li className="flex gap-3">
              <span className="font-display text-xl text-brand tabular-nums">03</span>
              Rien n&apos;est envoyé : les saisies restent sur cet appareil.
            </li>
          </ol>
          <Link
            href={publicEntryLinks.preview}
            className="mt-5 inline-flex min-h-12 items-center justify-center gap-2 rounded-pill bg-forest px-6 text-base font-semibold text-white shadow-soft transition-all hover:-translate-y-0.5 hover:bg-forest-strong"
          >
            Ouvrir l&apos;espace d&apos;aperçu
          </Link>
        </div>
      </div>
    </LedgerSection>
  );
}

export function PublicBuilder() {
  return (
    <LedgerSection
      eyebrow="Site internet"
      title="Votre site, avec votre identité."
      description="Chaque restaurant dispose de son propre espace public. Le moteur est commun ; l'identité ne l'est pas."
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(18rem,0.7fr)] lg:items-start">
        <div className="space-y-4">
          {publicBuilderPoints.map((point) => (
            <div key={point.id} className="border-l-[3px] border-brand pl-4">
              <p className="text-sm font-bold text-ink">{point.title}</p>
              <p className="mt-1 text-sm leading-6 text-ink-soft">{point.detail}</p>
            </div>
          ))}
        </div>
        <div className="rounded-card border border-border/70 bg-surface p-5 shadow-soft">
          <p className="eyebrow text-brand">Cycle de publication</p>
          <ol className="mt-3 space-y-3 text-sm leading-6 text-ink-soft">
            <li className="flex gap-2">
              <span className="font-bold text-ink">Brouillon</span> · vous modifiez sans exposer.
            </li>
            <li className="flex gap-2">
              <span className="font-bold text-ink">Prévisualisation</span> · desktop et mobile avant
              publication.
            </li>
            <li className="flex gap-2">
              <span className="font-bold text-ink">Publication</span> · la version choisie devient
              publique.
            </li>
          </ol>
          <p className="mt-4 border-t border-border/70 pt-3 text-xs leading-5 text-ink-soft">
            Cette page présente Mijora. Le site de chaque restaurant est un espace séparé,
            avec ses propres couleurs et son propre menu.
          </p>
        </div>
      </div>
    </LedgerSection>
  );
}

export function PublicPricing() {
  return (
    <LedgerSection
      eyebrow="Tarification"
      title="Le prix se discutera avec la maison."
      description="Mijora se prépare avec un restaurant pilote. Aucun montant n'est annoncé avant validation."
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="service-card p-5">
          <p className="eyebrow text-brand">Ce qui est prévu</p>
          <ul className="mt-3 space-y-2 text-sm text-ink-soft">
            <li className="flex gap-2"><CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-success" /> Gestion complète du service</li>
            <li className="flex gap-2"><CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-success" /> Site public personnalisé</li>
            <li className="flex gap-2"><CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-success" /> Accompagnement de mise en route</li>
          </ul>
        </div>
        <div className="border-l-[3px] border-brand bg-sun-soft/60 p-5">
          <p className="eyebrow text-brand">Ce qui n&apos;est pas annoncé</p>
          <p className="mt-2 text-sm leading-6 text-ink">
            Ni abonnement, ni essai gratuit, ni montant : ces éléments restent à valider avec le
            restaurant pilote. Les formules et leurs prix seront publiés ici dès qu&apos;ils seront
            décidés.
          </p>
          <Link href={publicEntryLinks.onboarding} className="mt-4 inline-flex min-h-11 items-center gap-2 border-b border-ink text-sm font-semibold text-ink transition-colors hover:text-brand">
            Configurer le restaurant
          </Link>
        </div>
      </div>
    </LedgerSection>
  );
}

export function PublicVoices() {
  return (
    <LedgerSection
      eyebrow="Témoignages"
      title="Les premiers retours viendront du terrain."
      description="Aucun témoignage n'est publié avant la phase pilote : nous préférons une citation vérifiée à une phrase inventée."
    >
      <div className="border-l-[3px] border-brand bg-surface p-5 text-sm leading-6 text-ink-soft">
        Le restaurant pilote teste les parcours de gestion et de site public. Ses retours seront
        publiés ici, avec son accord et sans réécriture.
      </div>
    </LedgerSection>
  );
}

export function PublicFaq() {
  return (
    <LedgerSection
      eyebrow="Questions"
      title="Ce qu'on nous demande souvent."
      description="Des réponses courtes, sans jargon."
    >
      <div className="divide-y divide-border/70">
        {publicFaqItems.map((item) => (
          <details key={item.id} className="group py-4">
            <summary className="flex cursor-pointer list-none items-start justify-between gap-4">
              <span className="font-display text-xl leading-tight text-ink">{item.question}</span>
              <span className="mt-1 text-brand transition-transform group-open:rotate-90">
                <ArrowRightIcon className="h-5 w-5" />
              </span>
            </summary>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-ink-soft">{item.answer}</p>
          </details>
        ))}
      </div>
    </LedgerSection>
  );
}
