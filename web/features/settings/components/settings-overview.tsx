"use client";

import Link from "next/link";
import type { ComponentType, ReactNode } from "react";
import { useLocalSettings } from "../hooks/use-local-settings";
import { activeModuleCount, settingsSections, modeLabels } from "../services/settings-rules";
import type { SettingsSectionKey } from "../types/settings.types";
import { useLocalActivity } from "@/shared/hooks/use-local-activity";
import {
  ArrowRightIcon,
  BellIcon,
  CustomersIcon,
  FinanceIcon,
  HomeIcon,
  MenuBookIcon,
  KeyIcon,
  ReportIcon,
  SettingsIcon,
  SyncIcon,
  TeamIcon,
  UserIcon,
} from "@/shared/components/icons";
import {
  DemoNote,
  LedgerFigure,
  LedgerSection,
  StatusBadge,
  WorkspaceHero,
} from "@/shared/components/ui";

const sectionIcons: Record<SettingsSectionKey, ComponentType<{ className?: string }>> = {
  profil: UserIcon,
  restaurant: HomeIcon,
  site: MenuBookIcon,
  preferences: SettingsIcon,
  paiements: FinanceIcon,
  notifications: BellIcon,
  etablissements: TeamIcon,
  securite: KeyIcon,
  journal: ReportIcon,
  aide: CustomersIcon,
  donnees: SyncIcon,
};

export function SettingsOverview({ children }: { children?: ReactNode }) {
  const settings = useLocalSettings();
  const activity = useLocalActivity();
  const sections = settingsSections(settings);
  const enabledPayments = settings.payments.methods.filter((method) => method.enabled);
  const activeEstablishments = settings.establishments.filter((item) => item.active);

  return (
    <div className="space-y-10">
      <WorkspaceHero
        eyebrow="Paramètres · l’esprit de la maison"
        title="La maison, comme vous la faites tourner."
        description="Modes, établissements, paiements et notifications."
        image="/images/chicken-braise-demo-leg.jpg"
        primaryHref="/parametres/restaurant"
        primaryLabel="Configurer le restaurant"
        secondaryHref="/parametres/aide"
        secondaryLabel="Aide et diagnostic"
      />

      <div className="flex flex-wrap items-center gap-3">
        <DemoNote />
      </div>

      <div className="grid gap-8 border-y border-border py-6 sm:grid-cols-2 xl:grid-cols-4">
        <LedgerFigure
          value={String(activeModuleCount(settings.preferences))}
          label="Modules actifs"
          note={`Mode ${modeLabels[settings.preferences.mode].toLocaleLowerCase("fr-FR")}`}
          tone="neutral"
        />
        <LedgerFigure
          value={String(enabledPayments.length)}
          label="Moyens de paiement"
          tone={enabledPayments.length > 0 ? "success" : "warning"}
        />
        <LedgerFigure
          value={String(activeEstablishments.length)}
          label="Établissements actifs"
        />
        <LedgerFigure
          value={String(activity.length)}
          label="Actions enregistrées"
        />
      </div>

      <LedgerSection
        eyebrow="Réglages"
        title="Les réglages de la maison"
      >
        <div className="divide-y divide-border/70">
          {sections.map((section) => {
            const Icon = sectionIcons[section.key];
            return (
              <Link
                key={section.key}
                href={section.href}
                className="group flex flex-col gap-3 py-4 transition-colors hover:bg-inset/60 sm:flex-row sm:items-center sm:gap-5"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-border bg-surface text-forest-text">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline gap-2">
                    <span className="font-display text-xl text-ink">{section.title}</span>
                  </span>
                  <span className="mt-1 block text-sm text-ink-soft">{section.description}</span>
                </span>
                <span className="flex items-center gap-3 sm:shrink-0">
                  <StatusBadge tone={section.tone}>{section.state}</StatusBadge>
                  <ArrowRightIcon className="h-5 w-5 text-ink-soft transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            );
          })}
        </div>
      </LedgerSection>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(18rem,0.8fr)]">
        <LedgerSection
          eyebrow="Lecture rapide"
          title="Ce qui est déjà réglé"
          description="Un résumé lisible, sans masquer les manques."
        >
          <dl className="grid gap-6 sm:grid-cols-2">
            <div className="border-l-2 border-l-forest pl-4">
              <dt className="eyebrow text-ink-soft">Identité</dt>
              <dd className="mt-2 font-display text-xl text-ink">
                {settings.restaurant.displayName || "Non renseignée"}
              </dd>
              <dd className="mt-1 text-xs text-ink-soft">
                {settings.restaurant.city || "Ville à préciser"} · devise F CFA sans décimale
              </dd>
            </div>
            <div className="border-l-2 border-l-forest pl-4">
              <dt className="eyebrow text-ink-soft">Profil</dt>
              <dd className="mt-2 font-display text-xl text-ink">
                {settings.profile.fullName || "À compléter"}
              </dd>
              <dd className="mt-1 text-xs text-ink-soft">{settings.profile.role}</dd>
            </div>
            <div className="border-l-2 border-l-sage pl-4">
              <dt className="eyebrow text-ink-soft">Notifications</dt>
              <dd className="mt-2 text-sm font-semibold text-ink">
                Silence de {settings.notifications.quietHoursStart} à{" "}
                {settings.notifications.quietHoursEnd}
              </dd>
              <dd className="mt-1 text-xs text-ink-soft">
                Canaux actifs uniquement, aucune alerte envoyée depuis cet écran.
              </dd>
            </div>
            <div className="border-l-2 border-l-sage pl-4">
              <dt className="eyebrow text-ink-soft">Salle</dt>
              <dd className="mt-2 text-sm font-semibold text-ink">
                {settings.preferences.tableService ? "Service de salle activé" : "Service de salle facultatif"}
              </dd>
              <dd className="mt-1 text-xs text-ink-soft">
                Les réservations restent consultables sans plan de salle.
              </dd>
            </div>
          </dl>
        </LedgerSection>

        <aside className="space-y-8">
          <LedgerSection eyebrow="Raccourci" title="Journal d'activité">
            <Link
              href="/parametres/journal"
              className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-pill border border-border bg-surface px-5 text-sm font-semibold text-ink transition-colors hover:bg-surface-muted"
            >
              Ouvrir le journal
            </Link>
          </LedgerSection>
        </aside>
      </div>

      {children}
    </div>
  );
}
