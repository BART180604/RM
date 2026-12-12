"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import {
  ArrowDownIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  CheckIcon,
  SparkIcon,
} from "@/shared/components/icons";
import { SiteImageField } from "./site-image-field";
import {
  SelectField,
  StatusBadge,
  TextAreaField,
  TextField,
} from "@/shared/components/ui";
import {
  initialSiteBuilderState,
  type SiteBuilderState,
  type SiteBuilderVersion,
} from "../types/site-builder.types";
import { editableSectionFields } from "../services/site-config-editor";
import {
  siteTemplateIds,
  siteThemeIds,
  typographyIds,
  type SiteConfig,
  type SiteSectionId,
} from "../types/site-config.types";

const sectionLabels: Record<SiteSectionId, string> = {
  hero: "Hero",
  about: "La maison",
  featured: "À la une",
  "menu-preview": "Carte",
  gallery: "Galerie",
  hours: "Horaires",
  contact: "Contact",
  "order-cta": "Commander",
};

const themeLabels: Record<string, string> = {
  "pure-white-gold": "Pure White & Gold (clair)",
  "obsidian-champagne": "Obsidian & Champagne (sombre)",
};

const templateLabels: Record<string, string> = {
  "luxury-dining": "Luxury Dining",
};

const typographyLabels: Record<string, string> = {
  "instrument-dm": "Instrument Serif · DM Sans",
  "georgia-dm": "Georgia · DM Sans",
  "palatino-dm": "Palatino · DM Sans",
};

function toOptions(values: readonly string[], labels: Record<string, string>) {
  return values.map((value) => ({ value, label: labels[value] ?? value }));
}

export function SiteBuilder({
  config,
  tenantSlug,
  versions,
  hasPublished,
  readiness,
  saveAction,
}: {
  config: SiteConfig;
  tenantSlug: string | null;
  versions: readonly SiteBuilderVersion[];
  hasPublished: boolean;
  readiness: { ready: boolean; issues: string[] };
  saveAction: (state: SiteBuilderState, formData: FormData) => Promise<SiteBuilderState>;
}) {
  const [state, formAction, pending] = useActionState(saveAction, initialSiteBuilderState);
  const [order, setOrder] = useState<SiteSectionId[]>(() =>
    [...config.sections]
      .sort((left, right) => left.order - right.order)
      .map((section) => section.id),
  );

  function move(index: number, delta: -1 | 1): void {
    setOrder((current) => {
      const target = index + delta;
      if (target < 0 || target >= current.length) {
        return current;
      }
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  const visibleOf = (id: SiteSectionId) =>
    config.sections.find((section) => section.id === id)?.visible ?? false;

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(19rem,0.8fr)] xl:items-start">
      <form action={formAction} className="space-y-5">
        <input type="hidden" name="sectionOrder" value={order.join(",")} />

        <section className="ledger-panel">
          <div className="ledger-panel__head">
            <h2 className="ledger-panel__title">Identité publique</h2>
          </div>
          <div className="ledger-panel__body grid gap-4 sm:grid-cols-2">
            <TextField id="site-name" name="name" label="Nom du restaurant" defaultValue={config.identity.name} required />
            <TextField id="site-tagline" name="tagline" label="Accroche" defaultValue={config.identity.tagline} maxLength={160} />
            <SiteImageField id="site-logo" name="logoPath" label="Logo" hint="Image carrée conseillée." defaultValue={config.identity.logoPath ?? ""} />
            <TextField id="site-city" name="city" label="Ville" defaultValue={config.identity.contact.city ?? ""} />
            <TextField id="site-phone" name="phone" label="Téléphone" defaultValue={config.identity.contact.phone ?? ""} inputMode="tel" />
            <TextField id="site-email" name="email" label="E-mail" defaultValue={config.identity.contact.email ?? ""} type="email" />
            <TextField id="site-address" name="address" label="Adresse" defaultValue={config.identity.contact.address ?? ""} />
            <TextField id="site-instagram" name="instagram" label="Instagram (URL)" defaultValue={config.identity.socials.instagram ?? ""} />
            <TextField id="site-facebook" name="facebook" label="Facebook (URL)" defaultValue={config.identity.socials.facebook ?? ""} />
            <TextField id="site-whatsapp" name="whatsapp" label="WhatsApp (URL)" defaultValue={config.identity.socials.whatsapp ?? ""} />
            <TextField id="site-website" name="website" label="Site web (URL)" defaultValue={config.identity.socials.website ?? ""} />
            <div className="sm:col-span-2">
              <TextAreaField id="site-description" name="description" label="Description" defaultValue={config.identity.description} rows={3} />
            </div>
          </div>
        </section>

        <section className="ledger-panel">
          <div className="ledger-panel__head">
            <h2 className="ledger-panel__title">Hero</h2>
            <p className="ledger-panel__desc">Le contenu vient du restaurant, jamais du template.</p>
          </div>
          <div className="ledger-panel__body grid gap-4 sm:grid-cols-2">
            <TextField id="hero-eyebrow" name="heroEyebrow" label="Sur-titre" defaultValue={config.hero.eyebrow} />
            <TextField id="hero-accent" name="heroAccent" label="Mot accentué" defaultValue={config.hero.accent} />
            <TextField id="hero-title" name="heroTitle" label="Titre" defaultValue={config.hero.title} required className="sm:col-span-2" />
            <TextField id="hero-cta-label" name="heroCtaLabel" label="Libellé du bouton" defaultValue={config.hero.ctaLabel} />
            <TextField id="hero-cta-href" name="heroCtaHref" label="Lien du bouton" defaultValue={config.hero.ctaHref} />
            <div className="sm:col-span-2">
              <SiteImageField id="hero-image" name="heroImagePath" label="Photo du hero" hint="Paysage ou carré, affichée en cercle sur le site." defaultValue={config.hero.imagePath ?? ""} />
            </div>
            <div className="sm:col-span-2">
              <TextAreaField id="hero-description" name="heroDescription" label="Description du hero" defaultValue={config.hero.description} rows={2} />
            </div>
          </div>
        </section>

        <section className="ledger-panel">
          <div className="ledger-panel__head">
            <h2 className="ledger-panel__title">Template et thème</h2>
            <p className="ledger-panel__desc">Deux notions distinctes : composition et apparence.</p>
          </div>
          <div className="ledger-panel__body grid gap-4 sm:grid-cols-2">
            <SelectField id="site-template" name="templateId" label="Template" defaultValue={config.templateId} options={toOptions(siteTemplateIds, templateLabels)} />
            <SelectField id="site-typography" name="typographyId" label="Typographie" defaultValue={config.theme.typographyId} options={toOptions(typographyIds, typographyLabels)} />
            <SelectField id="site-theme" name="themeId" label="Thème" defaultValue={config.theme.themeId} options={toOptions(siteThemeIds, themeLabels)} />
            <SelectField id="site-dark-theme" name="darkThemeId" label="Thème sombre" defaultValue={config.theme.darkThemeId ?? ""} options={[{ value: "", label: "Aucun" }, ...toOptions(siteThemeIds, themeLabels)]} />
            <label className="flex min-h-11 items-center gap-2 text-sm font-semibold text-ink">
              <input type="checkbox" name="followSystem" defaultChecked={config.theme.followSystem} className="h-4 w-4 accent-[var(--accent-primary)]" />
              Suivre la préférence de l&apos;appareil
            </label>
            <div className="flex flex-wrap items-end gap-3 sm:col-span-2">
              <label className="flex flex-col gap-1 text-sm font-bold text-ink">
                Accent du restaurant
                <input
                  type="color"
                  name="accentColor"
                  defaultValue={config.theme.accentOverride ?? "#c7a66a"}
                  className="h-11 w-16 cursor-pointer rounded-lg border border-border bg-surface p-1"
                />
              </label>
              <label className="flex min-h-11 items-center gap-2 text-sm font-semibold text-ink">
                <input
                  type="checkbox"
                  name="useCustomAccent"
                  defaultChecked={config.theme.accentOverride !== null}
                  className="h-4 w-4 accent-[var(--accent-primary)]"
                />
                Utiliser cet accent au lieu de celui du thème
              </label>
            </div>
          </div>
        </section>

        <section className="ledger-panel">
          <div className="ledger-panel__head">
            <h2 className="ledger-panel__title">Sections</h2>
            <p className="ledger-panel__desc">Ordre décidé par l&apos;exploitant, chaque section une fois.</p>
          </div>
          <div className="ledger-panel__body">
            <ol className="space-y-1.5">
              {order.map((id, index) => {
                const fields = editableSectionFields[id] ?? [];
                const content =
                  config.sections.find((section) => section.id === id)?.content ?? {};
                return (
                  <li key={id} className="border-b border-border/60 py-2 last:border-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="w-6 text-xs tabular-nums text-ink-soft">{String(index + 1).padStart(2, "0")}</span>
                      <label className="flex min-h-11 flex-1 items-center gap-2 text-sm font-semibold text-ink">
                        <input type="checkbox" name={`section-${id}`} defaultChecked={visibleOf(id)} className="h-4 w-4 accent-[var(--accent-primary)]" />
                        {sectionLabels[id]}
                      </label>
                      <button type="button" onClick={() => move(index, -1)} disabled={index === 0} aria-label={`Monter ${sectionLabels[id]}`} className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-ink-soft disabled:opacity-35">
                        <ArrowUpIcon className="h-4 w-4" />
                      </button>
                      <button type="button" onClick={() => move(index, 1)} disabled={index === order.length - 1} aria-label={`Descendre ${sectionLabels[id]}`} className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-ink-soft disabled:opacity-35">
                        <ArrowDownIcon className="h-4 w-4" />
                      </button>
                    </div>
                    {fields.length > 0 ? (
                      <div className="mt-1.5 grid gap-2 pl-8 sm:grid-cols-2">
                        {fields.map((field) => (
                          <label key={field} className="flex flex-col gap-1 text-[0.62rem] font-bold uppercase tracking-micro text-ink-soft">
                            {field === "title" ? "Titre affiché" : "Texte affiché"}
                            <input
                              name={`section-${field}-${id}`}
                              defaultValue={content[field] ?? ""}
                              maxLength={field === "title" ? 160 : 2000}
                              className="min-h-10 rounded-lg border border-border bg-surface px-2.5 text-sm font-normal normal-case tracking-normal text-ink"
                            />
                          </label>
                        ))}
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        <section className="ledger-panel">
          <div className="ledger-panel__head">
            <h2 className="ledger-panel__title">Affichage de la carte</h2>
          </div>
          <div className="ledger-panel__body flex flex-wrap gap-4">
            <label className="flex min-h-11 items-center gap-2 text-sm font-semibold text-ink">
              <input type="checkbox" name="showPrices" defaultChecked={config.menu.showPrices} className="h-4 w-4 accent-[var(--accent-primary)]" />
              Afficher les prix
            </label>
            <label className="flex min-h-11 items-center gap-2 text-sm font-semibold text-ink">
              <input type="checkbox" name="showUnavailable" defaultChecked={config.menu.showUnavailable} className="h-4 w-4 accent-[var(--accent-primary)]" />
              Afficher les plats indisponibles
            </label>
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <div className="flex flex-wrap gap-2">
            <button type="submit" name="intent" value="save" disabled={pending} className="inline-flex min-h-11 items-center gap-2 rounded-pill border border-ink bg-surface px-5 text-sm font-semibold text-ink transition-colors hover:bg-inset disabled:opacity-55">
              Enregistrer le brouillon
            </button>
            <button type="submit" name="intent" value="publish" disabled={pending} className="inline-flex min-h-11 items-center gap-2 rounded-pill bg-forest px-5 text-sm font-semibold text-white transition-colors hover:bg-forest-strong disabled:opacity-55">
              Publier
              <ArrowRightIcon className="h-4 w-4" />
            </button>
          </div>
          {state.status !== "idle" ? (
            <p role="status" className={`text-sm font-medium ${state.status === "error" ? "text-danger-ink" : "text-forest-text"}`}>
              {state.message}
            </p>
          ) : null}
        </div>
      </form>

      <aside className="space-y-5">
        <section className="ledger-panel">
          <div className="ledger-panel__head">
            <h2 className="ledger-panel__title">État du site</h2>
            <StatusBadge tone={hasPublished ? "success" : "warning"}>
              {hasPublished ? "Publié" : "Non publié"}
            </StatusBadge>
          </div>
          <div className="ledger-panel__body space-y-3 text-sm text-ink-soft">
            {tenantSlug ? (
              <>
                <p>
                  <Link href={`/r/${tenantSlug}/apercu`} className="font-semibold text-brand hover:underline">
                    Aperçu privé du brouillon
                  </Link>{" "}
                  · réservé à la session du restaurant.
                </p>
                <p>
                  <Link href={`/r/${tenantSlug}`} className="font-semibold text-brand hover:underline">
                    Version publique
                  </Link>{" "}
                  · ne sert que la dernière version publiée.
                </p>
              </>
            ) : (
              <p>
                Ce compte n&apos;est pas encore relié à un site public dans cet aperçu : la
                configuration reste modifiable, sans lien de prévisualisation.
              </p>
            )}
            <p>
              <Link href="/parametres/site/commandes" className="font-semibold text-brand hover:underline">
                Commandes du site
              </Link>{" "}
              · suivre et faire avancer les commandes reçues.
            </p>
          </div>
        </section>

        <section className="ledger-panel">
          <div className="ledger-panel__head">
            <h2 className="ledger-panel__title">Avant publication</h2>
            {readiness.ready ? (
              <StatusBadge tone="success"><CheckIcon className="h-3.5 w-3.5" /> Prêt</StatusBadge>
            ) : (
              <StatusBadge tone="warning">{readiness.issues.length} point{readiness.issues.length > 1 ? "s" : ""}</StatusBadge>
            )}
          </div>
          <div className="ledger-panel__body">
            {readiness.ready ? (
              <p className="text-sm text-ink-soft">Les conditions minimales sont réunies.</p>
            ) : (
              <ul className="space-y-1.5 text-sm text-ink-soft">
                {readiness.issues.map((issue) => (
                  <li key={issue} className="flex gap-2">
                    <SparkIcon className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                    {issue}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section className="ledger-panel">
          <div className="ledger-panel__head">
            <h2 className="ledger-panel__title">Versions</h2>
            <StatusBadge tone="neutral">{versions.length}</StatusBadge>
          </div>
          <div className="ledger-panel__body">
            {versions.length === 0 ? (
              <p className="text-sm text-ink-soft">Aucune version enregistrée.</p>
            ) : (
              <ul className="space-y-2">
                {versions.map((version) => (
                  <li key={version.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2 text-xs last:border-0 last:pb-0">
                    <span className="min-w-0">
                      <span className="block font-semibold text-ink">{version.status} · {version.note || "Sans note"}</span>
                      <span className="text-ink-soft">{new Date(version.createdAt).toLocaleString("fr-FR", { timeZone: "Africa/Porto-Novo" })}</span>
                    </span>
                    <form action={version.restore}>
                      <button type="submit" className="min-h-8 rounded-pill border border-border px-3 font-semibold text-ink-soft transition-colors hover:bg-inset hover:text-ink">
                        Restaurer
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </aside>
    </div>
  );
}
