"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { useLocalSettings } from "../hooks/use-local-settings";
import { SettingsPageHeader } from "./settings-page-header";
import { activeModuleCount, modeLabels } from "../services/settings-rules";
import { AlertIcon, CheckIcon, DownloadIcon, SyncIcon } from "@/shared/components/icons";
import {
  LedgerField,
  LedgerSection,
  SignalStrip,
  StatusBadge,
} from "@/shared/components/ui";

const faq = [
  {
    question: "Les données de cet aperçu sont-elles envoyées quelque part ?",
    answer:
      "Non. Les commandes, paiements, réservations, dépenses et réglages restent dans le stockage local de ce navigateur. Aucun appel à l'API n'est effectué.",
  },
  {
    question: "Un paiement mobile money peut-il apparaître « payé » hors ligne ?",
    answer:
      "Non. Un paiement électronique ne sera déclaré confirmé qu'après vérification du prestataire. Hors ligne, seul un brouillon avec clé idempotente peut être conservé.",
  },
  {
    question: "Faut-il utiliser les réservations et le plan de salle ?",
    answer:
      "Non. Ce sont des modules facultatifs. Une activité de livraison ou à emporter peut fonctionner sans aucune table ni réservation.",
  },
  {
    question: "Comment corriger une erreur de commande ou de caisse ?",
    answer:
      "Par une correction tracée : annulation, contre-écriture, remboursement ou mouvement inverse. Aucune transaction confirmée n'est supprimée physiquement.",
  },
  {
    question: "Qui peut voir les montants et les rôles ?",
    answer:
      "Dans cet aperçu, toute personne ayant accès au navigateur. En production, l'API devra filtrer par tenant et par rôle, et journaliser les actions sensibles.",
  },
  {
    question: "Les notifications sont-elles réellement envoyées ?",
    answer:
      "Non. Les préférences décrivent seulement une intention. Les canaux SMS, e-mail, WhatsApp et push nécessiteront un fournisseur configuré côté serveur.",
  },
  {
    question: "Peut-on restaurer une sauvegarde depuis cet écran ?",
    answer:
      "Non. La sauvegarde et l'exercice de restauration se préparent hors de l'application, selon la procédure d'exploitation. Un bouton local ne prouverait rien.",
  },
];

const stores = [
  { key: "restaumanager.order-drafts.v1", label: "Brouillons de commandes" },
  { key: "restaumanager.payments.v1", label: "Paiements et corrections" },
  { key: "restaumanager.cash-sessions.v1", label: "Sessions de caisse" },
  { key: "restaumanager.reservations.v1", label: "Réservations" },
  { key: "restaumanager.dining-tables.v1", label: "Tables de salle" },
  { key: "restaumanager.settings.v1", label: "Paramètres" },
  { key: "restaumanager.activity-log.v1", label: "Journal d'activité" },
];

function subscribeStorage(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  return () => window.removeEventListener("storage", onStoreChange);
}

function presentStoresSnapshot(): string {
  return stores
    .filter((store) => window.localStorage.getItem(store.key) !== null)
    .map((store) => store.key)
    .join("|");
}

export function HelpCenter() {
  const settings = useLocalSettings();
  const online = useSyncExternalStore(
    (onStoreChange) => {
      window.addEventListener("online", onStoreChange);
      window.addEventListener("offline", onStoreChange);
      return () => {
        window.removeEventListener("online", onStoreChange);
        window.removeEventListener("offline", onStoreChange);
      };
    },
    () => navigator.onLine,
    () => true,
  );
  const presentSnapshot = useSyncExternalStore(
    subscribeStorage,
    presentStoresSnapshot,
    () => "",
  );
  const presentKeys = presentSnapshot ? presentSnapshot.split("|") : [];

  return (
    <div className="space-y-10">
      <SettingsPageHeader
        code="SET-09"
        title="Comprendre l'aperçu avant de le confondre avec le service."
        description="Les réponses ci-dessous décrivent ce que cette version locale fait réellement, et ce qui restera à brancher et à valider."
      />

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(18rem,0.8fr)]">
        <div className="space-y-10">
          <LedgerSection
            index="01"
            eyebrow="Questions fréquentes"
            title="Ce que l'aperçu fait, et ne fait pas"
            description="Chaque réponse peut être lue sans jargon et sans supposer une connexion."
          >
            <div className="divide-y divide-border/70">
              {faq.map((item) => (
                <details key={item.question} className="group py-4">
                  <summary className="flex cursor-pointer list-none items-start justify-between gap-4">
                    <span className="font-display text-xl text-ink">{item.question}</span>
                    <span className="mt-1 text-brand transition-transform group-open:rotate-90">
                      <svg
                        viewBox="0 0 24 24"
                        className="h-5 w-5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="m9 6 6 6-6 6" />
                      </svg>
                    </span>
                  </summary>
                  <p className="mt-3 max-w-2xl text-sm text-ink-soft">{item.answer}</p>
                </details>
              ))}
            </div>
          </LedgerSection>

          <LedgerSection
            index="02"
            eyebrow="Support"
            title="Préparer un signalement utile"
            description="Le contact exact sera fixé avec le restaurant pilote. En attendant, rassembler ces éléments évite les allers-retours."
          >
            <ol className="space-y-3 text-sm text-ink-soft">
              <li>1. Noter l&apos;écran et l&apos;action tentée, en français simple.</li>
              <li>2. Indiquer l&apos;heure et le fuseau (Africa/Porto-Novo).</li>
              <li>3. Dire si l&apos;appareil était en ligne ou hors ligne.</li>
              <li>4. Joindre une capture si elle ne contient ni secret ni donnée client inutile.</li>
              <li>5. Ne jamais transmettre de mot de passe, clé ou donnée de carte.</li>
            </ol>
            <div className="mt-6 border-l-4 border-l-forest bg-surface px-4 py-3">
              <p className="eyebrow text-ink-soft">Contact</p>
              <p className="mt-1 text-sm text-ink">
                Adresse et numéro de support à confirmer avec le pilote. Aucun contact fictif
                n&apos;est affiché pour éviter un faux canal.
              </p>
            </div>
          </LedgerSection>
        </div>

        <aside className="space-y-8">
          <LedgerSection index="03" eyebrow="Diagnostic" title="État de cet appareil">
            <dl>
              <LedgerField
                label="Connexion"
                value={
                  <span className="inline-flex items-center gap-2">
                    <SyncIcon className={`h-4 w-4 ${online ? "text-success" : "text-danger"}`} />
                    {online ? "En ligne" : "Hors ligne"}
                  </span>
                }
                detail="Aucun envoi automatique n'est déclenché."
              />
              <LedgerField label="Devise" value="XOF · montants entiers" />
              <LedgerField label="Fuseau" value="Africa/Porto-Novo" />
              <LedgerField label="Mode" value={modeLabels[settings.preferences.mode]} />
              <LedgerField
                label="Modules actifs"
                value={String(activeModuleCount(settings.preferences))}
              />
              <LedgerField label="Version" value="Aperçu local" detail="Sans API ni migration." />
            </dl>
          </LedgerSection>

          <LedgerSection index="04" eyebrow="Stockage" title="Données présentes">
            <p className="text-sm text-ink-soft">
              {presentKeys.length === 0
                ? "Aucune donnée métier n'est encore enregistrée sur cet appareil."
                : `${presentKeys.length} espace${presentKeys.length > 1 ? "s" : ""} de stockage local détecté${presentKeys.length > 1 ? "s" : ""}.`}
            </p>
            <ul className="mt-3 space-y-2 text-xs text-ink-soft">
              {stores.map((store) => {
                const present = presentKeys.includes(store.key);
                return (
                  <li key={store.key} className="flex items-start gap-2">
                    {present ? (
                      <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                    ) : (
                      <span className="mt-1 h-3 w-3 shrink-0 rounded-full border border-border" />
                    )}
                    <span>
                      {store.label} · {present ? "présent" : "vide"}
                    </span>
                  </li>
                );
              })}
            </ul>
          </LedgerSection>

          <SignalStrip label="À valider par le pilote" tone="warning">
            <span className="inline-flex items-start gap-2">
              <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
              Aucune de ces réponses ne remplace un essai terrain. Les observations doivent être
              consignées avant de considérer le module terminé.
            </span>
          </SignalStrip>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/parametres/journal"
              className="inline-flex min-h-11 items-center gap-2 rounded-pill border border-border bg-surface px-4 text-sm font-semibold text-forest hover:bg-sage-pale"
            >
              Journal d&apos;activité
            </Link>
            <Link
              href="/rapports"
              className="inline-flex min-h-11 items-center gap-2 rounded-pill border border-border bg-surface px-4 text-sm font-semibold text-forest hover:bg-sage-pale"
            >
              <DownloadIcon className="h-4 w-4" />
              Rapports
            </Link>
          </div>

          <StatusBadge tone="lavender">Aucun diagnostic transmis</StatusBadge>
        </aside>
      </div>
    </div>
  );
}
