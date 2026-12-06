"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useLocalStaff } from "@/features/staff/hooks/use-local-staff";
import { demoStaff } from "@/features/staff/services/demo-staff";
import { saveStaffMember } from "@/features/staff/services/local-staff";
import {
  deactivateStaffMember,
  formatPhone,
  reactivateStaffMember,
  roleLabel,
  staffInitials,
  statusLabel,
} from "@/features/staff/services/staff-rules";
import type { StaffEventType, StaffMember } from "@/features/staff/types/staff.types";
import { AlertIcon, ArrowRightIcon, PhoneIcon } from "@/shared/components/icons";
import {
  DemoNote,
  EmptyState,
  LedgerField,
  LedgerFigure,
  LedgerSection,
  SignalStrip,
  StatusBadge,
  TextAreaField,
  TextField,
} from "@/shared/components/ui";
import { formatDate } from "@/shared/utils/formatDate";

const eventLabels: Record<StaffEventType, string> = {
  CREATION: "Fiche créée",
  ROLE_CHANGE: "Rôle modifié",
  DESACTIVATION: "Accès désactivé",
  REACTIVATION: "Accès réactivé",
};

export function StaffMemberDetail({ memberId }: { memberId: string }) {
  const local = useLocalStaff();
  const [actor, setActor] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const members = [...local, ...demoStaff];
  const member = members.find((item) => item.id === memberId);

  if (!member) {
    return (
      <EmptyState
        title="Fiche introuvable"
        description="Cette fiche n'est pas disponible sur cet appareil."
        action={
          <Link
            href="/equipe"
            className="inline-flex min-h-11 items-center justify-center rounded-pill bg-terracotta px-5 text-sm font-semibold text-white"
          >
            Retour à l&apos;équipe
          </Link>
        }
      />
    );
  }

  const currentMember = member;
  const activePermissions = member.status === "ACTIF" ? "Accès affiché" : "Accès suspendu";

  function submitAction(event: FormEvent<HTMLFormElement>, action: "desactiver" | "reactiver") {
    event.preventDefault();
    setError("");
    setSuccess("");
    try {
      const updated: StaffMember =
        action === "desactiver"
          ? deactivateStaffMember(currentMember, {
              reason,
              actor,
              at: new Date().toISOString(),
            })
          : reactivateStaffMember(currentMember, { actor, at: new Date().toISOString() });
      saveStaffMember(updated);
      setSuccess(
        action === "desactiver"
          ? "Accès désactivé. La fiche et le motif sont conservés."
          : "Accès réactivé. L'historique de désactivation reste visible.",
      );
      setReason("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "L'action n'a pas pu être enregistrée.");
    }
  }

  return (
    <div className="space-y-10">
      <header className="grid gap-6 border-b-2 border-ink pb-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <p className="eyebrow text-brand page-reveal__item" style={{ animationDelay: "60ms" }}>Fiche collaborateur · TEAM-03</p>
          <div className="mt-2 flex flex-wrap items-center gap-4">
            <span className="page-reveal__item flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-sage-pale font-display text-xl text-forest-strong" style={{ animationDelay: "100ms" }}>
              {staffInitials(member.name)}
            </span>
            <h1 className="font-display text-4xl leading-tight text-ink sm:text-5xl page-reveal__item" style={{ animationDelay: "140ms" }}>{member.name}</h1>
          </div>
          <p className="mt-3 flex flex-wrap items-center gap-3 text-sm text-ink-soft page-reveal__item" style={{ animationDelay: "200ms" }}>
            <span>{roleLabel(member.role)}</span>
            <StatusBadge
              tone={
                member.status === "ACTIF"
                  ? "success"
                  : member.status === "INVITATION"
                    ? "warning"
                    : "neutral"
              }
            >
              {statusLabel(member.status)}
            </StatusBadge>
            {member.origin === "demo" ? <DemoNote /> : null}
          </p>
        </div>
        <Link
          href={`/equipe/${member.id}/modifier`}
          className="page-reveal__item inline-flex min-h-12 items-center justify-center gap-2 rounded-pill border border-ink px-6 py-3 text-sm font-semibold text-ink transition-colors hover:bg-inset"
          style={{ animationDelay: "260ms" }}
        >
          Corriger la fiche
          <ArrowRightIcon className="h-4 w-4" />
        </Link>
      </header>

      {error ? (
        <div role="alert" className="flex gap-3 border-l-4 border-danger bg-danger-surface px-4 py-3">
          <AlertIcon className="mt-0.5 h-5 w-5 text-danger-ink" />
          <div>
            <p className="font-semibold text-danger-ink">Action refusée.</p>
            <p className="mt-1 text-sm text-ink">{error}</p>
          </div>
        </div>
      ) : null}

      {success ? <SignalStrip label="Fiche mise à jour" tone="success">{success}</SignalStrip> : null}

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(18rem,0.8fr)]">
        <div className="space-y-10">
          <LedgerSection index="01" eyebrow="Coordonnées" title="Repères de contact">
            <dl>
              <LedgerField
                label="Téléphone"
                value={
                  <span className="inline-flex items-center gap-2">
                    <PhoneIcon className="h-4 w-4 text-brand" />
                    {formatPhone(member.phone)}
                  </span>
                }
              />
              <LedgerField label="E-mail" value={member.email || "Non renseigné"} />
              <LedgerField
                label="Établissements"
                value={member.establishmentIds.join(", ") || "Aucun établissement précisé"}
              />
              <LedgerField label="Note" value={member.note || "Aucune note"} />
            </dl>
          </LedgerSection>

          <LedgerSection
            index="02"
            eyebrow="Historique"
            title="Ce qui s'est passé, dans l'ordre"
            description="Aucune ligne n'est supprimée. Une désactivation et une réactivation restent lisibles."
          >
            {member.history.map((event) => (
              <article key={event.id} className="grid gap-2 border-b border-border/70 py-4 last:border-b-0 sm:grid-cols-[11rem_minmax(0,1fr)]">
                <div>
                  <p className="eyebrow text-brand">{eventLabels[event.type]}</p>
                  <p className="mt-1 text-xs text-ink-soft">{formatDate(event.at)}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-ink">{event.note}</p>
                  <p className="mt-1 text-xs text-ink-soft">{event.actor}</p>
                </div>
              </article>
            ))}
          </LedgerSection>
        </div>

        <aside className="space-y-8">
          <LedgerSection index="03" eyebrow="Accès" title="Lecture actuelle">
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-1">
              <LedgerFigure
                value={roleLabel(member.role)}
                label="Rôle affiché"
                note={activePermissions}
              />
              <LedgerFigure
                value={formatDate(member.deactivatedAt)}
                label="Dernière désactivation"
                note={member.deactivationReason ?? "Aucune désactivation enregistrée."}
              />
            </div>
            <Link
              href="/equipe/roles"
              className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-brand underline-offset-4 hover:underline"
            >
              Lire les droits de ce rôle
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </LedgerSection>

          <LedgerSection index="04" eyebrow="Action sensible" title="Changer l'accès">
            {member.role === "PROPRIETAIRE" ? (
              <SignalStrip label="Propriétaire" tone="warning">
                Le propriétaire ne peut pas être désactivé. C&apos;est une règle
                de continuité, pas un oubli.
              </SignalStrip>
            ) : member.status === "DESACTIVE" ? (
              <form onSubmit={(event) => submitAction(event, "reactiver")} className="space-y-4">
                <TextField
                  id="reactivate-actor"
                  label="Qui réactive cet accès ?"
                  value={actor}
                  onChange={(event) => setActor(event.target.value)}
                  required
                />
                <button
                  type="submit"
                  className="inline-flex min-h-12 items-center justify-center rounded-pill border border-ink px-6 py-3 text-sm font-semibold text-ink transition-colors hover:bg-inset"
                >
                  Réactiver sans effacer l&apos;historique
                </button>
              </form>
            ) : (
              <form onSubmit={(event) => submitAction(event, "desactiver")} className="space-y-4">
                <TextField
                  id="deactivate-actor"
                  label="Qui désactive cet accès ?"
                  value={actor}
                  onChange={(event) => setActor(event.target.value)}
                  required
                />
                <TextAreaField
                  id="deactivate-reason"
                  label="Motif de la désactivation"
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  placeholder="Fin de collaboration, changement de poste…"
                  required
                />
                <button
                  type="submit"
                  className="inline-flex min-h-12 items-center justify-center rounded-pill bg-terracotta px-6 py-3 text-sm font-semibold text-white shadow-float transition-colors hover:bg-terracotta-strong"
                >
                  Désactiver et conserver la trace
                </button>
              </form>
            )}
          </LedgerSection>

          <SignalStrip label="Décision humaine" tone="warning">
            Désactiver une fiche n&apos;est pas une suppression. Aucune collaboration passée ne
            disparaît de l&apos;historique.
          </SignalStrip>
        </aside>
      </div>
    </div>
  );
}
