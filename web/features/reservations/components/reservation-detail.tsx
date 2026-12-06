"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useLocalDiningRoom, useLocalReservations } from "../hooks/use-local-reservations";
import { demoReservations, demoTables, demoZones } from "../services/demo-reservations";
import { saveReservation } from "../services/local-reservations";
import {
  applyReservationAction,
  channelLabel,
  formatPhone,
  formatReservationDay,
  formatReservationRange,
  formatReservationTime,
  isTerminalStatus,
  serviceDate,
  statusLabel,
  statusTone,
  tableHasConflict,
  tableLabel,
} from "../services/reservation-rules";
import type { ReservationAction } from "../types/reservations.types";
import { recordActivity } from "@/shared/utils/local-activity";
import { ArrowRightIcon, CalendarIcon, CheckIcon, TableIcon } from "@/shared/components/icons";
import {
  Button,
  DemoNote,
  EmptyState,
  LedgerField,
  LedgerSection,
  SelectField,
  SignalStrip,
  StatusBadge,
  TextAreaField,
  TextField,
} from "@/shared/components/ui";

function formatEventDate(value: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Africa/Porto-Novo",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function actionLabel(action: ReservationAction): string {
  const labels: Record<ReservationAction, string> = {
    CONFIRMER: "Confirmer",
    INSTALLER: "Installer les clients",
    HONORER: "Marquer honorée",
    ANNULER: "Annuler",
    ABSENT: "Constater une absence",
    ASSIGNER_TABLE: "Attribuer la table",
  };
  return labels[action];
}

export function ReservationDetail({ reservationId }: { reservationId: string }) {
  const localReservations = useLocalReservations();
  const { tables: localTables } = useLocalDiningRoom();
  const demo = useMemo(() => demoReservations(), []);
  const tables = useMemo(() => [...localTables, ...demoTables], [localTables]);
  const zones = useMemo(() => [...demoZones], []);
  const reservation =
    localReservations.find((item) => item.id === reservationId) ??
    demo.find((item) => item.id === reservationId) ??
    null;

  const [author, setAuthor] = useState("Propriétaire");
  const [reason, setReason] = useState("");
  const [tableId, setTableId] = useState(reservation?.tableId ?? "");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  if (!reservation) {
    return (
      <EmptyState
        icon={<CalendarIcon className="h-8 w-8" />}
        title="Réservation introuvable"
        description="Cette demande n'est pas disponible sur cet appareil."
        action={
          <Link
            href="/reservations"
            className="inline-flex min-h-11 items-center rounded-pill bg-forest px-5 text-sm font-semibold text-white"
          >
            Retour au registre
          </Link>
        }
      />
    );
  }

  const readOnly = reservation.origin === "demo";
  const terminal = isTerminalStatus(reservation.status);
  const zoneName = zones.find((zone) => zone.id === tables.find((table) => table.id === reservation.tableId)?.zoneId)?.name;

  function run(action: ReservationAction) {
    if (!reservation) {
      return;
    }
    setError("");
    setFeedback("");
    try {
      const updated = applyReservationAction(reservation, {
        action,
        author,
        reason,
        tableId,
        now: new Date(),
        tables,
        existing: [...localReservations, ...demo],
      });
      saveReservation(updated);
      recordActivity({
        actor: author.trim() || "Propriétaire",
        action: actionLabel(action),
        targetType: "RESERVATION",
        targetId: updated.id,
        detail: reason.trim() || `${updated.customerName} · ${statusLabel(updated.status)}.`,
      });
      setReason("");
      setFeedback(`${actionLabel(action)} : enregistré ici.`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "L'action n'a pas pu être enregistrée.");
    }
  }

  const available = tables.filter(
    (table) =>
      table.active &&
      table.capacity >= reservation.partySize &&
      !tableHasConflict(
        {
          tableId: table.id,
          startsAt: reservation.startsAt,
          durationMinutes: reservation.durationMinutes,
        },
        [...localReservations, ...demo],
        reservation.id,
      ),
  );

  return (
    <div className="space-y-10">
      <header className="grid gap-6 border-b-2 border-ink pb-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <p className="eyebrow text-brand page-reveal__item" style={{ animationDelay: "60ms" }}>Réservation · RES-03</p>
          <div className="mt-2 flex flex-wrap items-end gap-x-4 gap-y-2 page-reveal__item" style={{ animationDelay: "120ms" }}>
            <p className="detail-focus-number">{reservation.partySize}</p>
            <h1 className="font-display text-4xl leading-tight text-ink sm:text-5xl">
              {reservation.customerName}
            </h1>
          </div>
          <p className="mt-3 text-sm text-ink-soft page-reveal__item" style={{ animationDelay: "200ms" }}>
            {formatReservationDay(serviceDate(reservation.startsAt))} ·{" "}
            {formatReservationRange(reservation)} · {reservation.partySize} couvert
            {reservation.partySize > 1 ? "s" : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-3 page-reveal__item" style={{ animationDelay: "260ms" }}>
          {!readOnly && !terminal ? (
            <Link
              href={`/reservations/${reservation.id}/modifier`}
              className="inline-flex min-h-11 items-center gap-2 rounded-pill border border-ink px-5 text-sm font-semibold text-ink transition-colors hover:bg-inset"
            >
              Corriger la demande
            </Link>
          ) : null}
          <Link
            href="/reservations"
            className="inline-flex min-h-11 items-center gap-2 border-b border-ink text-sm font-semibold text-ink transition-colors hover:text-brand"
          >
            Registre
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-3 page-reveal__item" style={{ animationDelay: "300ms" }}>
        {readOnly ? <DemoNote /> : null}
        <StatusBadge tone={statusTone(reservation.status)}>{statusLabel(reservation.status)}</StatusBadge>
        <span className="text-xs text-ink-soft">
          {readOnly ? "Exemple, non modifiable." : "Demande conservée sur cet appareil."}
        </span>
      </div>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(18rem,0.8fr)]">
        <div className="space-y-10">
          <LedgerSection index="01" eyebrow="Demande" title="Ce qui a été convenu">
            <dl>
              <LedgerField label="Client" value={reservation.customerName} detail={formatPhone(reservation.customerPhone)} />
              <LedgerField label="Canal" value={channelLabel(reservation.channel)} />
              <LedgerField
                label="Créneau"
                value={`${formatReservationDay(serviceDate(reservation.startsAt))} à ${formatReservationTime(reservation.startsAt)}`}
                detail={`Durée prévue : ${reservation.durationMinutes} minutes`}
              />
              <LedgerField
                label="Table"
                value={tableLabel(tables, reservation.tableId)}
                detail={zoneName ? zoneName : "Aucune zone attribuée"}
              />
              <LedgerField label="Préférences" value={reservation.preferences || "Aucune"} />
              <LedgerField label="Note interne" value={reservation.note || "Aucune"} />
              {reservation.cancelReason ? (
                <LedgerField label="Motif d'annulation" value={reservation.cancelReason} />
              ) : null}
            </dl>
          </LedgerSection>

          <LedgerSection
            index="02"
            eyebrow="Historique"
            title="Chaque geste reste lisible"
            description="Aucune ligne n'est supprimée : une correction s'ajoute à l'histoire."
          >
            <ol className="space-y-4">
              {reservation.history.map((event) => (
                <li key={event.id} className="border-l-2 border-border pl-4">
                  <p className="font-semibold text-ink">{event.label}</p>
                  <p className="mt-1 text-sm text-ink-soft">{event.detail}</p>
                  <p className="mt-1 text-xs text-ink-soft">
                    {event.author} · {formatEventDate(event.at)}
                  </p>
                </li>
              ))}
            </ol>
          </LedgerSection>
        </div>

        <aside className="space-y-8">
          {!readOnly && !terminal ? (
            <LedgerSection index="03" eyebrow="Décision" title="Faire avancer la demande">
              <div className="space-y-4">
                <TextField
                  id="reservation-author"
                  label="Auteur de l'action"
                  value={author}
                  onChange={(event) => setAuthor(event.target.value)}
                  required
                />
                <TextAreaField
                  id="reservation-reason"
                  label="Motif"
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  placeholder="Obligatoire pour une annulation ou une absence."
                  hint="Le motif est conservé dans l'historique."
                />
                <div className="grid gap-2 sm:grid-cols-2">
                  <Button type="button" variant="secondary" onClick={() => run("CONFIRMER")}>
                    Confirmer
                  </Button>
                  <Button type="button" variant="secondary" onClick={() => run("INSTALLER")}>
                    Installer
                  </Button>
                  <Button type="button" variant="secondary" onClick={() => run("HONORER")}>
                    Honorée
                  </Button>
                  <Button type="button" variant="secondary" onClick={() => run("ABSENT")}>
                    Absence
                  </Button>
                  <Button type="button" variant="terracotta" className="sm:col-span-2" onClick={() => run("ANNULER")}>
                    Annuler la réservation
                  </Button>
                </div>
                {error ? (
                  <p role="alert" className="rounded-2xl bg-danger-surface px-4 py-3 text-sm font-medium text-danger-ink">
                    {error}
                  </p>
                ) : null}
                {feedback ? (
                  <p role="status" className="flex items-start gap-2 rounded-2xl bg-sage-pale px-4 py-3 text-sm font-semibold text-forest-strong">
                    <CheckIcon className="h-5 w-5" />
                    {feedback}
                  </p>
                ) : null}
              </div>
            </LedgerSection>
          ) : null}

          {!readOnly && !terminal ? (
            <LedgerSection index="04" eyebrow="Table" title="Attribution manuelle">
              <div className="space-y-4">
                <SelectField
                  id="reservation-assign-table"
                  label="Table disponible"
                  value={tableId}
                  onChange={(event) => setTableId(event.target.value)}
                  options={[
                    { value: "", label: "Sans table" },
                    ...available.map((table) => ({
                      value: table.id,
                      label: `${table.name} · ${table.capacity} couverts`,
                    })),
                  ]}
                  hint="Seules les tables assez grandes et libres sur ce créneau sont listées."
                />
                <Button type="button" variant="secondary" fullWidth onClick={() => run("ASSIGNER_TABLE")} disabled={!tableId}>
                  <TableIcon className="h-4 w-4" />
                  Attribuer cette table
                </Button>
              </div>
            </LedgerSection>
          ) : null}

          <SignalStrip label="Aucune automatisation" tone="warning">
            Le système ne déplace pas une table, ne libère pas un créneau et ne déclare pas une
            absence à la place du restaurateur.
          </SignalStrip>

          <Link
            href="/reservations/plan-de-salle"
            className="inline-flex min-h-11 items-center gap-2 rounded-pill border border-border bg-surface px-4 text-sm font-semibold text-forest hover:bg-sage-pale"
          >
            <TableIcon className="h-4 w-4" />
            Voir le plan de salle
          </Link>
        </aside>
      </div>
    </div>
  );
}
