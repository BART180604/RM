"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useLocalStaff } from "@/features/staff/hooks/use-local-staff";
import {
  createStaffMember,
  roleLabel,
  staffRoles,
  updateStaffMember,
} from "@/features/staff/services/staff-rules";
import { saveStaffMember } from "@/features/staff/services/local-staff";
import type { StaffDraftInput, StaffMember } from "@/features/staff/types/staff.types";
import { AlertIcon, ArrowRightIcon } from "@/shared/components/icons";
import {
  ConsentField,
  LedgerField,
  LedgerSection,
  SelectField,
  SignalStrip,
  TextAreaField,
  TextField,
} from "@/shared/components/ui";

let fallbackCounter = 0;

function localId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  fallbackCounter += 1;
  return `${prefix}-${Date.now()}-${fallbackCounter}`;
}

const emptyDraft: StaffDraftInput = {
  name: "",
  phone: "",
  email: "",
  role: "CAISSIER",
  establishmentLine: "",
  note: "",
};

function draftFromMember(member: StaffMember): StaffDraftInput {
  return {
    name: member.name,
    phone: member.phone,
    email: member.email,
    role: member.role,
    establishmentLine: member.establishmentIds.join(", "),
    note: member.note,
  };
}

export function StaffMemberForm({ member }: { member?: StaffMember }) {
  const router = useRouter();
  const localMembers = useLocalStaff();
  const [draft, setDraft] = useState<StaffDraftInput>(
    member ? draftFromMember(member) : emptyDraft,
  );
  const [error, setError] = useState("");
  const [consent, setConsent] = useState(false);
  const [consentError, setConsentError] = useState("");

  function update(field: keyof StaffDraftInput, value: string) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!consent) {
      setConsentError("Cochez cette case pour enregistrer la fiche.");
      return;
    }
    setConsentError("");
    try {
      const saved = member
        ? updateStaffMember(member, draft, [...localMembers])
        : createStaffMember({
            input: draft,
            id: localId("STAFF-LOCAL"),
            createdAt: new Date().toISOString(),
            existing: [...localMembers],
          });
      saveStaffMember(saved);
      router.push(`/equipe/${saved.id}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "La fiche n'a pas pu être enregistrée.");
    }
  }

  return (
    <div className="space-y-10">
      <header className="grid gap-6 border-b-2 border-ink pb-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <p className="eyebrow text-brand page-reveal__item" style={{ animationDelay: "60ms" }}>Fiche collaborateur · TEAM-02</p>
          <h1 className="mt-2 font-display text-4xl leading-tight text-ink sm:text-5xl page-reveal__item" style={{ animationDelay: "130ms" }}>
            {member ? "Corriger une fiche, pas réécrire son histoire." : "Ajouter une personne quand le besoin existe."}
          </h1>
          <p className="mt-4 max-w-2xl text-sm text-ink-soft page-reveal__item" style={{ animationDelay: "200ms" }}>
            Enregistrer une fiche ne crée pas de compte d&apos;accès et n&apos;envoie aucune
            invitation. Le mode indépendant reste valable sans cette étape.
          </p>
        </div>
        <Link
          href="/equipe"
          className="page-reveal__item inline-flex min-h-11 items-center gap-2 border-b border-ink text-sm font-semibold text-ink transition-colors hover:text-brand"
          style={{ animationDelay: "260ms" }}
        >
          Retour à l&apos;équipe
          <ArrowRightIcon className="h-4 w-4" />
        </Link>
      </header>

      {error ? (
        <div role="alert" className="flex gap-3 border-l-4 border-danger bg-danger-surface px-4 py-3">
          <AlertIcon className="mt-0.5 h-5 w-5 text-danger-ink" />
          <div>
            <p className="font-semibold text-danger-ink">Fiche refusée.</p>
            <p className="mt-1 text-sm text-ink">{error}</p>
          </div>
        </div>
      ) : null}

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(18rem,0.8fr)]">
        <form onSubmit={handleSubmit} className="space-y-10">
          <LedgerSection
            index="01"
            eyebrow="Identité"
            title="Coordonnées de la personne"
            description="Un téléphone ou une adresse e-mail suffit. Le numéro sert surtout à retrouver la fiche."
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                id="staff-name"
                label="Nom"
                value={draft.name}
                onChange={(event) => update("name", event.target.value)}
                placeholder="Nom et prénom"
                required
              />
              <TextField
                id="staff-phone"
                label="Téléphone"
                inputMode="tel"
                value={draft.phone}
                onChange={(event) => update("phone", event.target.value)}
                placeholder="97 12 34 56"
              />
              <TextField
                id="staff-email"
                label="E-mail"
                type="email"
                value={draft.email}
                onChange={(event) => update("email", event.target.value)}
                placeholder="prenom@exemple.bj"
              />
              <TextField
                id="staff-establishments"
                label="Établissements"
                value={draft.establishmentLine}
                onChange={(event) => update("establishmentLine", event.target.value)}
                placeholder="Cotonou, Porto-Novo"
                hint="Séparez les établissements par une virgule."
              />
            </div>
          </LedgerSection>

          <LedgerSection
            index="02"
            eyebrow="Rôle"
            title="Choisir un périmètre lisible"
            description="Le rôle affiché ici doit rester compréhensible par la personne concernée."
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <SelectField
                id="staff-role"
                label="Rôle"
                value={draft.role}
                onChange={(event) => update("role", event.target.value)}
                options={staffRoles.map((role) => ({ value: role, label: roleLabel(role) }))}
                required
              />
              <div className="border-l-2 border-l-brand pl-4">
                <p className="eyebrow text-brand">Rôle sélectionné</p>
                <p className="mt-2 font-display text-3xl text-ink">{roleLabel(draft.role)}</p>
                <p className="mt-2 text-xs text-ink-soft">
                  Les droits détaillés restent à lire dans la matrice, dans la version en ligne pour l&apos;application.
                </p>
              </div>
            </div>
            <div className="mt-5">
              <TextAreaField
                id="staff-note"
                label="Note utile"
                value={draft.note}
                onChange={(event) => update("note", event.target.value)}
                placeholder="Préférence de contact, contexte, périmètre convenu…"
              />
            </div>
          </LedgerSection>

          <ConsentField
            id="staff-consent"
            checked={consent}
            onChange={(checked) => {
              setConsent(checked);
              if (checked) setConsentError("");
            }}
            purpose="gérer la fiche de ce collaborateur (nom, contact et rôle)"
            error={consentError}
          />

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-ink pt-5">
            <p className="text-xs text-ink-soft">
              Aucune invitation n&apos;est envoyée et aucun accès n&apos;est créé.
            </p>
            <button
              type="submit"
              className="inline-flex min-h-12 items-center justify-center rounded-pill bg-terracotta px-6 py-3 text-sm font-semibold text-white shadow-float transition-colors hover:bg-terracotta-strong"
            >
              Enregistrer la fiche
            </button>
          </div>
        </form>

        <aside className="space-y-8">
          <LedgerSection index="03" eyebrow="Rappel" title="Ce que cette fiche ne fait pas">
            <dl>
              <LedgerField label="Compte d'accès" value="Non créé" detail="L'identité reste à créer dans la version en ligne." />
              <LedgerField label="Invitation" value="Non envoyée" detail="Aucun message n'est simulé." />
              <LedgerField label="Suppression" value="Jamais" detail="Une fiche se désactive avec un motif." />
            </dl>
          </LedgerSection>

          <SignalStrip label="Propriétaire unique" tone="warning">
            Un seul propriétaire est autorisé. Un rôle peut changer, l&apos;historique de la
            fiche reste conservé.
          </SignalStrip>
        </aside>
      </div>
    </div>
  );
}
