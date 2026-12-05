"use client";

import Link from "next/link";
import { useState } from "react";
import { useLocalStaff } from "@/features/staff/hooks/use-local-staff";
import { demoStaff } from "@/features/staff/services/demo-staff";
import {
  formatPhone,
  roleLabel,
  searchStaffMembers,
  staffInitials,
  statusLabel,
} from "@/features/staff/services/staff-rules";
import type { StaffStatus } from "@/features/staff/types/staff.types";
import { ArrowRightIcon, KeyIcon, UserIcon } from "@/shared/components/icons";
import {
  DemoNote,
  LedgerFigure,
  LedgerSection,
  SignalStrip,
  StatusBadge,
} from "@/shared/components/ui";

type Filter = "TOUS" | "ACTIFS" | "DESACTIVES";

const filters: { value: Filter; label: string }[] = [
  { value: "TOUS", label: "Tous" },
  { value: "ACTIFS", label: "Accès actif" },
  { value: "DESACTIVES", label: "Accès désactivé" },
];

function tone(status: StaffStatus): "success" | "warning" | "neutral" {
  if (status === "ACTIF") {
    return "success";
  }
  if (status === "INVITATION") {
    return "warning";
  }
  return "neutral";
}

export function TeamOverview() {
  const local = useLocalStaff();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("TOUS");
  const members = [...local, ...demoStaff];
  const filtered = searchStaffMembers(members, query).filter((member) => {
    if (filter === "ACTIFS") {
      return member.status === "ACTIF";
    }
    if (filter === "DESACTIVES") {
      return member.status === "DESACTIVE";
    }
    return true;
  });
  const activeCount = members.filter((member) => member.status === "ACTIF").length;

  return (
    <div className="space-y-10">
      <header className="grid gap-6 border-b-2 border-ink pb-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <p className="eyebrow text-brand">Équipe · TEAM-01</p>
          <h1 className="mt-2 max-w-3xl font-display text-4xl leading-[1.05] text-ink sm:text-5xl">
            Travailler seul est une configuration complète.
          </h1>
          <p className="mt-4 max-w-2xl text-sm text-ink-soft">
            Cette feuille existe pour quand l&apos;activité grandit. Elle ne suggère pas qu&apos;un
            propriétaire indépendant a quelque chose à corriger.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/equipe/roles"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-pill border border-ink px-6 py-3 text-sm font-semibold text-ink transition-colors hover:bg-inset"
          >
            <KeyIcon className="h-5 w-5" />
            Voir les droits
          </Link>
          <Link
            href="/equipe/nouveau"
            className="inline-flex min-h-12 items-center justify-center rounded-pill bg-terracotta px-6 py-3 text-sm font-semibold text-white shadow-float transition-colors hover:bg-terracotta-strong"
          >
            Ajouter une personne
          </Link>
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <DemoNote />
        <span className="text-xs text-ink-soft">Fiches d&apos;exemple, aucun accès réel créé.</span>
      </div>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(18rem,0.8fr)]">
        <LedgerSection
          index="01"
          eyebrow="Feuille d'équipe"
          title="Qui peut faire quoi"
          description="Le rôle se lit ici. L'autorisation réelle reste vérifiée par la version en ligne, jamais par cet écran."
        >
          <form role="search" onSubmit={(event) => event.preventDefault()} className="flex flex-wrap items-end gap-4">
            <div className="min-w-[14rem] flex-1">
              <label htmlFor="staff-search" className="eyebrow text-ink-soft">
                Chercher une personne
              </label>
              <input
                id="staff-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Nom, téléphone, rôle…"
                className="mt-2 min-h-12 w-full rounded-2xl border border-border bg-surface px-4 text-sm text-ink focus:border-brand"
              />
            </div>
            <div className="flex flex-wrap gap-4">
              {filters.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setFilter(item.value)}
                  aria-pressed={filter === item.value}
                  className={`min-h-11 border-b-2 pb-1 text-sm font-semibold transition-colors ${
                    filter === item.value
                      ? "border-brand text-brand"
                      : "border-transparent text-ink-soft hover:text-ink"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </form>

          <div className="mt-6 hidden grid-cols-[minmax(0,1fr)_9rem_10rem] gap-4 border-b border-ink pb-2 lg:grid">
            <p className="eyebrow text-ink-soft">Personne</p>
            <p className="eyebrow text-ink-soft">Rôle</p>
            <p className="eyebrow text-right text-ink-soft">Accès</p>
          </div>
          {filtered.length === 0 ? (
            <p className="border-b border-border/70 py-6 text-sm text-ink-soft">
              Aucune fiche ne correspond à cette recherche.
            </p>
          ) : (
            filtered.map((member) => (
              <article
                key={member.id}
                className="grid gap-3 border-b border-border/70 py-4 last:border-b-0 lg:grid-cols-[minmax(0,1fr)_9rem_10rem] lg:items-center lg:gap-4"
              >
                <div className="flex min-w-0 items-center gap-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-sage-pale font-display text-lg text-forest-strong">
                    {staffInitials(member.name)}
                  </span>
                  <div className="min-w-0">
                    <Link
                      href={`/equipe/${member.id}`}
                      className="font-display text-xl text-ink underline-offset-4 hover:underline"
                    >
                      {member.name}
                    </Link>
                    <p className="mt-1 text-xs text-ink-soft">{formatPhone(member.phone)}</p>
                  </div>
                </div>
                <p className="text-sm font-semibold text-ink">{roleLabel(member.role)}</p>
                <div className="lg:text-right">
                  <StatusBadge tone={tone(member.status)}>{statusLabel(member.status)}</StatusBadge>
                </div>
              </article>
            ))
          )}
        </LedgerSection>

        <aside className="space-y-8">
          <LedgerSection index="02" eyebrow="Lecture rapide" title="État de la feuille">
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-1">
              <LedgerFigure
                value={String(activeCount)}
                label="Accès actifs"
                note="Les accès désactivés restent dans l'historique."
                tone="success"
              />
              <LedgerFigure
                value={String(members.length)}
                label="Fiches conservées"
                note="Aucune fiche n'est supprimée."
              />
            </div>
            <div className="mt-6 flex gap-3 text-sm text-ink-soft">
              <UserIcon className="mt-0.5 h-5 w-5 text-brand" />
              <p>
                Le propriétaire peut garder cette feuille vide et continuer à exploiter seul.
              </p>
            </div>
            <Link
              href="/equipe/roles"
              className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-brand underline-offset-4 hover:underline"
            >
              Lire la matrice des droits
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </LedgerSection>

          <SignalStrip label="Frontière de sécurité" tone="warning">
            Masquer un bouton n&apos;est pas une autorisation. Chaque action sensible doit être
            refusée par la version en ligne si le rôle ne la permet pas.
          </SignalStrip>
        </aside>
      </div>
    </div>
  );
}
