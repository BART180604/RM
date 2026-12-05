"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useLocalDiningRoom, useLocalReservations } from "../hooks/use-local-reservations";
import { demoReservations, demoTables } from "../services/demo-reservations";
import {
  addDays,
  channelLabel,
  formatReservationDay,
  formatReservationTime,
  formatShortDay,
  reservationTotals,
  reservationsForDay,
  reservationsForWeek,
  statusLabel,
  statusTone,
  tableLabel,
  todayServiceDate,
  weekDays,
} from "../services/reservation-rules";
import type { DiningTable, Reservation } from "../types/reservations.types";
import { CalendarIcon, ChevronLeftIcon, PlusIcon, TableIcon } from "@/shared/components/icons";
import {
  DemoNote,
  EmptyState,
  LedgerFigure,
  LedgerSection,
  SignalStrip,
  StatusBadge,
} from "@/shared/components/ui";

type View = "jour" | "semaine";

function reservationRow(reservation: Reservation, tables: readonly DiningTable[]) {
  return (
    <article
      key={reservation.id}
      className="grid gap-3 border-b border-border/70 py-4 last:border-b-0 lg:grid-cols-[6rem_minmax(0,1fr)_9rem_8rem] lg:items-center lg:gap-4"
    >
      <p className="font-display text-2xl text-ink tabular-nums">
        {formatReservationTime(reservation.startsAt)}
      </p>
      <div className="min-w-0">
        <Link
          href={`/reservations/${reservation.id}`}
          className="font-display text-xl text-ink underline-offset-4 hover:underline"
        >
          {reservation.customerName}
        </Link>
        <p className="mt-1 text-xs text-ink-soft">
          {reservation.partySize} couvert{reservation.partySize > 1 ? "s" : ""} ·{" "}
          {channelLabel(reservation.channel)}
          {reservation.preferences ? ` · ${reservation.preferences}` : ""}
        </p>
      </div>
      <p className="text-sm font-semibold text-ink">{tableLabel(tables, reservation.tableId)}</p>
      <div className="lg:text-right">
        <StatusBadge tone={statusTone(reservation.status)}>{statusLabel(reservation.status)}</StatusBadge>
      </div>
    </article>
  );
}

export function ReservationsOverview() {
  const localReservations = useLocalReservations();
  const { tables: localTables } = useLocalDiningRoom();
  const [day, setDay] = useState(todayServiceDate());
  const [view, setView] = useState<View>("jour");

  const demo = useMemo(() => demoReservations(), []);
  const reservations = useMemo(
    () => [...localReservations, ...demo],
    [localReservations, demo],
  );
  const tables = useMemo(() => [...localTables, ...demoTables], [localTables]);

  const dayReservations = reservationsForDay(reservations, day);
  const totals = reservationTotals(dayReservations);
  const week = reservationsForWeek(reservations, day);
  const days = weekDays(day);

  return (
    <div className="space-y-10">
      <header className="grid gap-6 border-b-2 border-ink pb-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <p className="eyebrow text-brand">Réservations · RES-01</p>
          <h1 className="mt-2 max-w-3xl font-display text-4xl leading-[1.05] text-ink sm:text-5xl">
            Le service de salle reste un choix, jamais une obligation.
          </h1>
          <p className="mt-4 max-w-2xl text-sm text-ink-soft">
            Ce registre ne s&apos;active que si l&apos;activité reçoit des tables. Une activité de
            livraison ou à emporter peut continuer sans plan de salle.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/reservations/plan-de-salle"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-pill border border-ink px-6 py-3 text-sm font-semibold text-ink transition-colors hover:bg-inset"
          >
            <TableIcon className="h-5 w-5" />
            Plan de salle
          </Link>
          <Link
            href="/reservations/nouvelle"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-pill bg-terracotta px-6 py-3 text-sm font-semibold text-white shadow-float transition-colors hover:bg-terracotta-strong"
          >
            <PlusIcon className="h-5 w-5" />
            Nouvelle réservation
          </Link>
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <DemoNote />
        <span className="text-xs text-ink-soft">
          Les réservations d&apos;exemple sont illustratives ; aucune confirmation n&apos;est envoyée.
        </span>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-end gap-3">
          <button
            type="button"
            onClick={() => setDay((current) => addDays(current, view === "jour" ? -1 : -7))}
            className="flex h-12 w-12 items-center justify-center rounded-pill border border-border bg-surface text-ink-soft transition-colors hover:bg-inset"
            aria-label={view === "jour" ? "Jour précédent" : "Semaine précédente"}
          >
            <ChevronLeftIcon className="h-5 w-5" />
          </button>
          <div>
            <label htmlFor="reservation-day" className="eyebrow text-ink-soft">
              Journée de service
            </label>
            <input
              id="reservation-day"
              type="date"
              value={day}
              onChange={(event) => setDay(event.target.value || todayServiceDate())}
              className="mt-2 min-h-12 rounded-2xl border border-border bg-surface px-4 text-sm text-ink focus:border-brand"
            />
          </div>
          <button
            type="button"
            onClick={() => setDay((current) => addDays(current, view === "jour" ? 1 : 7))}
            className="flex h-12 w-12 items-center justify-center rounded-pill border border-border bg-surface text-ink-soft transition-colors hover:bg-inset"
            aria-label={view === "jour" ? "Jour suivant" : "Semaine suivante"}
          >
            <CalendarIcon className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => setDay(todayServiceDate())}
            className="min-h-12 rounded-pill px-4 text-sm font-semibold text-brand hover:bg-brand-tint"
          >
            Aujourd&apos;hui
          </button>
        </div>
        <div className="flex gap-2" role="group" aria-label="Période affichée">
          {(["jour", "semaine"] as View[]).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setView(item)}
              aria-pressed={view === item}
              className={`min-h-11 rounded-pill px-4 text-sm font-semibold capitalize transition-colors ${
                view === item
                  ? "bg-forest text-white"
                  : "border border-border bg-surface text-ink-soft hover:bg-inset"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(18rem,0.8fr)]">
        <LedgerSection
          index="01"
          eyebrow={view === "jour" ? "Registre du jour" : "Registre de la semaine"}
          title={view === "jour" ? formatReservationDay(day) : `Semaine du ${formatShortDay(days[0])}`}
          description={
            view === "jour"
              ? "Ordre chronologique, table attribuée et état de la demande."
              : "Chaque journée garde sa liste ; les journées sans réservation restent visibles."
          }
          action={
            <Link
              href="/reservations/nouvelle"
              className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-brand underline-offset-4 hover:underline"
            >
              <PlusIcon className="h-4 w-4" />
              Ajouter
            </Link>
          }
        >
          {view === "jour" ? (
            dayReservations.length === 0 ? (
              <EmptyState
                icon={<CalendarIcon className="h-8 w-8" />}
                title="Journée sans réservation"
                description="C'est un état normal. Ajoutez une demande si un client appelle."
                action={
                  <Link
                    href="/reservations/nouvelle"
                    className="inline-flex min-h-11 items-center rounded-pill bg-forest px-5 text-sm font-semibold text-white"
                  >
                    Nouvelle réservation
                  </Link>
                }
              />
            ) : (
              <div>
                <div className="hidden grid-cols-[6rem_minmax(0,1fr)_9rem_8rem] gap-4 border-b border-ink pb-2 lg:grid">
                  <p className="eyebrow text-ink-soft">Heure</p>
                  <p className="eyebrow text-ink-soft">Client</p>
                  <p className="eyebrow text-ink-soft">Table</p>
                  <p className="eyebrow text-right text-ink-soft">État</p>
                </div>
                {dayReservations.map((reservation) => reservationRow(reservation, tables))}
              </div>
            )
          ) : (
            <div className="space-y-8">
              {days.map((weekDay) => {
                const entries = week[weekDay] ?? [];
                return (
                  <section key={weekDay} className="border-b border-border/70 pb-5 last:border-b-0">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-display text-xl text-ink">{formatShortDay(weekDay)}</h3>
                      <p className="text-xs text-ink-soft">
                        {entries.length} réservation{entries.length > 1 ? "s" : ""} ·{" "}
                        {reservationTotals(entries).covers} couvert
                        {reservationTotals(entries).covers > 1 ? "s" : ""}
                      </p>
                    </div>
                    {entries.length === 0 ? (
                      <p className="mt-2 text-sm text-ink-soft">Aucune réservation ce jour.</p>
                    ) : (
                      <div className="mt-3">
                        {entries.map((reservation) => reservationRow(reservation, tables))}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )}
        </LedgerSection>

        <aside className="space-y-8">
          <LedgerSection index="02" eyebrow="Lecture rapide" title="Journée sélectionnée">
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-1">
              <LedgerFigure
                value={String(totals.covers)}
                label="Couverts attendus"
                note="Hors réservations annulées ou absences."
                tone="success"
              />
              <LedgerFigure
                value={String(totals.withoutTable)}
                label="Sans table attribuée"
                note="Une demande peut rester sans table jusqu'à la confirmation."
                tone={totals.withoutTable > 0 ? "warning" : "neutral"}
              />
            </div>
            <dl className="mt-6 space-y-2 text-sm">
              <div className="flex justify-between gap-3 border-b border-border/60 pb-2">
                <dt className="text-ink-soft">Demandes à confirmer</dt>
                <dd className="font-semibold text-ink tabular-nums">{totals.pending}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-soft">Réservations confirmées</dt>
                <dd className="font-semibold text-ink tabular-nums">{totals.confirmed}</dd>
              </div>
            </dl>
          </LedgerSection>

          <SignalStrip label="Décision du restaurateur" tone="warning">
            Le sort d&apos;une table, d&apos;une absence ou d&apos;une annulation reste décidé par
            l&apos;exploitant. Aucune table n&apos;est attribuée automatiquement.
          </SignalStrip>
        </aside>
      </div>
    </div>
  );
}
