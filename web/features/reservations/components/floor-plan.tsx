"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { useLocalDiningRoom, useLocalReservations } from "../hooks/use-local-reservations";
import { demoReservations, demoTables, demoZones } from "../services/demo-reservations";
import { saveDiningTable, saveDiningZone } from "../services/local-reservations";
import {
  formatReservationDay,
  formatReservationTime,
  reservationsForDay,
  statusLabel,
  todayServiceDate,
} from "../services/reservation-rules";
import type { DiningTable, DiningZone } from "../types/reservations.types";
import { recordActivity } from "@/shared/utils/local-activity";
import { AlertIcon, ArrowRightIcon, PlusIcon, TableIcon } from "@/shared/components/icons";
import {
  Button,
  DemoNote,
  EmptyState,
  LedgerField,
  LedgerSection,
  SelectField,
  SignalStrip,
  StatusBadge,
  TextField,
} from "@/shared/components/ui";

function localId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}`;
}

export function FloorPlan() {
  const localReservations = useLocalReservations();
  const { tables: localTables, zones: localZones } = useLocalDiningRoom();
  const [day, setDay] = useState(todayServiceDate());
  const [zoneName, setZoneName] = useState("");
  const [tableName, setTableName] = useState("");
  const [zoneId, setZoneId] = useState("");
  const [capacity, setCapacity] = useState("2");
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const demo = useMemo(() => demoReservations(), []);
  const reservations = useMemo(() => [...localReservations, ...demo], [localReservations, demo]);
  const tables = useMemo(() => [...localTables, ...demoTables], [localTables]);
  const zones = useMemo(() => [...localZones, ...demoZones], [localZones]);
  const dayReservations = reservationsForDay(reservations, day);

  const zoneLabel = (id: string) => zones.find((zone) => zone.id === id)?.name ?? "Zone inconnue";

  function addZone(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setFeedback("");
    const name = zoneName.trim();
    if (name.length < 2) {
      setError("Indiquez un nom de zone d'au moins deux caractères.");
      return;
    }
    if (zones.some((zone) => zone.name.toLocaleLowerCase("fr-FR") === name.toLocaleLowerCase("fr-FR"))) {
      setError("Cette zone existe déjà.");
      return;
    }
    const zone: DiningZone = { id: localId("ZONE-LOCAL"), name, note: "" };
    saveDiningZone(zone);
    recordActivity({
      actor: "Propriétaire",
      action: "Zone de salle créée",
      targetType: "PARAMETRE",
      targetId: zone.id,
      detail: zone.name,
    });
    setZoneName("");
    setZoneId(zone.id);
    setFeedback("Zone ajoutée sur cet appareil.");
  }

  function addTable(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setFeedback("");
    const name = tableName.trim();
    const parsedCapacity = Number(capacity);
    if (name.length < 1) {
      setError("Donnez un nom ou un numéro à la table.");
      return;
    }
    if (!Number.isSafeInteger(parsedCapacity) || parsedCapacity < 1 || parsedCapacity > 40) {
      setError("La capacité doit être un entier entre 1 et 40 couverts.");
      return;
    }
    if (!zoneId) {
      setError("Choisissez une zone pour cette table.");
      return;
    }
    const table: DiningTable = {
      id: localId("TABLE-LOCAL"),
      name,
      zoneId,
      capacity: parsedCapacity,
      active: true,
      note: "",
    };
    saveDiningTable(table);
    recordActivity({
      actor: "Propriétaire",
      action: "Table créée",
      targetType: "PARAMETRE",
      targetId: table.id,
      detail: `${table.name} · ${zoneLabel(table.zoneId)} · ${table.capacity} couverts.`,
    });
    setTableName("");
    setCapacity("2");
    setFeedback("Table ajoutée sur cet appareil.");
  }

  function toggleTable(table: DiningTable) {
    saveDiningTable({ ...table, active: !table.active });
    recordActivity({
      actor: "Propriétaire",
      action: table.active ? "Table désactivée" : "Table réactivée",
      targetType: "PARAMETRE",
      targetId: table.id,
      detail: `${table.name} · aucune suppression.`,
    });
  }

  return (
    <div className="space-y-10">
      <header className="grid gap-6 border-b-2 border-ink pb-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <p className="eyebrow text-brand page-reveal__item" style={{ animationDelay: "60ms" }}>Plan de salle · RES-04 et RES-05</p>
          <h1 className="mt-2 max-w-3xl font-display text-4xl leading-[1.05] text-ink sm:text-5xl page-reveal__item" style={{ animationDelay: "130ms" }}>
            Une salle se décrit, elle ne s&apos;impose pas.
          </h1>
          <p className="mt-4 max-w-2xl text-sm text-ink-soft page-reveal__item" style={{ animationDelay: "200ms" }}>
            Zones, tables et capacité restent facultatifs. Une table désactivée est conservée dans
            l&apos;historique, jamais supprimée.
          </p>
        </div>
        <Link
          href="/reservations"
          className="page-reveal__item inline-flex min-h-11 items-center gap-2 border-b border-ink text-sm font-semibold text-ink transition-colors hover:text-brand"
          style={{ animationDelay: "260ms" }}
        >
          Retour au registre
          <ArrowRightIcon className="h-4 w-4" />
        </Link>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <DemoNote />
        <span className="text-xs text-ink-soft">
          Tables et réservations d&apos;exemple, aucune occupation réelle.
        </span>
      </div>

      {error ? (
        <div role="alert" className="flex gap-3 border-l-4 border-danger bg-danger-surface px-4 py-3">
          <AlertIcon className="mt-0.5 h-5 w-5 text-danger-ink" />
          <p className="text-sm font-medium text-ink">{error}</p>
        </div>
      ) : null}
      {feedback ? (
        <p role="status" className="rounded-2xl bg-sage-pale px-4 py-3 text-sm font-semibold text-forest-strong">
          {feedback}
        </p>
      ) : null}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <label htmlFor="floor-plan-day" className="eyebrow text-ink-soft">
            Journée observée
          </label>
          <input
            id="floor-plan-day"
            type="date"
            value={day}
            onChange={(event) => setDay(event.target.value || todayServiceDate())}
            className="mt-2 min-h-12 rounded-2xl border border-border bg-surface px-4 text-sm text-ink focus:border-brand"
          />
        </div>
        <p className="text-sm text-ink-soft">{formatReservationDay(day)}</p>
      </div>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(18rem,0.8fr)]">
        <div className="space-y-10">
          {zones.length === 0 ? (
            <EmptyState
              icon={<TableIcon className="h-8 w-8" />}
              title="Aucune zone décrite"
              description="Ajoutez une zone seulement si le service de salle existe."
            />
          ) : (
            zones.map((zone) => {
              const zoneTables = tables.filter((table) => table.zoneId === zone.id);
              return (
                <LedgerSection
                  key={zone.id}
                  index="01"
                  eyebrow="Zone"
                  title={zone.name}
                  description={zone.note || "Aucune note pour cette zone."}
                >
                  {zoneTables.length === 0 ? (
                    <p className="border-b border-border/70 py-4 text-sm text-ink-soft">
                      Aucune table dans cette zone.
                    </p>
                  ) : (
                    <div className="grid gap-4 sm:grid-cols-2">
                      {zoneTables.map((table) => {
                        const current = dayReservations.find(
                          (reservation) =>
                            reservation.tableId === table.id &&
                            ["CONFIRMEE", "INSTALLEE"].includes(reservation.status),
                        );
                        return (
                          <article
                            key={table.id}
                            className={`flex flex-col gap-3 rounded-card border p-4 ${
                              current ? "border-brand bg-brand-tint/50" : "border-border bg-surface"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <p className="font-display text-xl text-ink">{table.name}</p>
                                <p className="mt-1 text-xs text-ink-soft">
                                  {zoneLabel(table.zoneId)} · {table.capacity} couverts
                                </p>
                              </div>
                              <StatusBadge tone={!table.active ? "neutral" : current ? "warning" : "success"}>
                                {!table.active ? "Désactivée" : current ? "Occupée" : "Libre"}
                              </StatusBadge>
                            </div>
                            {current ? (
                              <div className="text-sm">
                                <p className="font-semibold text-ink">{current.customerName}</p>
                                <p className="mt-1 text-xs text-ink-soft">
                                  {formatReservationTime(current.startsAt)} · {current.partySize} couverts ·{" "}
                                  {statusLabel(current.status)}
                                </p>
                              </div>
                            ) : (
                              <p className="text-sm text-ink-soft">Aucune réservation active sur ce jour.</p>
                            )}
                            <button
                              type="button"
                              onClick={() => toggleTable(table)}
                              className="mt-auto inline-flex min-h-11 items-center justify-center rounded-pill border border-border px-4 text-xs font-semibold text-ink-soft transition-colors hover:bg-inset"
                            >
                              {table.active ? "Désactiver cette table" : "Réactiver cette table"}
                            </button>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </LedgerSection>
              );
            })
          )}
        </div>

        <aside className="space-y-8">
          <LedgerSection index="02" eyebrow="Zone" title="Ajouter une zone">
            <form onSubmit={addZone} className="space-y-4">
              <TextField
                id="zone-name"
                label="Nom de la zone"
                value={zoneName}
                onChange={(event) => setZoneName(event.target.value)}
                placeholder="Salle, terrasse, salon…"
              />
              <Button type="submit" variant="secondary" fullWidth>
                <PlusIcon className="h-4 w-4" />
                Ajouter la zone
              </Button>
            </form>
          </LedgerSection>

          <LedgerSection index="03" eyebrow="Table" title="Ajouter une table">
            <form onSubmit={addTable} className="space-y-4">
              <TextField
                id="table-name"
                label="Nom ou numéro"
                value={tableName}
                onChange={(event) => setTableName(event.target.value)}
                placeholder="Table 7, Comptoir 2…"
              />
              <SelectField
                id="table-zone"
                label="Zone"
                value={zoneId}
                onChange={(event) => setZoneId(event.target.value)}
                options={[
                  { value: "", label: "Choisir une zone" },
                  ...zones.map((zone) => ({ value: zone.id, label: zone.name })),
                ]}
              />
              <TextField
                id="table-capacity"
                label="Capacité (couverts)"
                type="number"
                inputMode="numeric"
                min={1}
                max={40}
                step={1}
                value={capacity}
                onChange={(event) => setCapacity(event.target.value)}
              />
              <Button type="submit" variant="secondary" fullWidth>
                <PlusIcon className="h-4 w-4" />
                Ajouter la table
              </Button>
            </form>
          </LedgerSection>

          <LedgerSection index="04" eyebrow="Lecture" title="Capacité de la salle">
            <dl>
              <LedgerField label="Zones décrites" value={String(zones.length)} />
              <LedgerField label="Tables actives" value={String(tables.filter((table) => table.active).length)} />
              <LedgerField
                label="Capacité totale"
                value={`${tables.filter((table) => table.active).reduce((total, table) => total + table.capacity, 0)} couverts`}
              />
            </dl>
          </LedgerSection>

          <SignalStrip label="Salle facultative" tone="neutral">
            Ne pas créer de plan de salle si l&apos;activité fonctionne uniquement en livraison ou à
            emporter. Aucun écran de commande ne dépend de cette page.
          </SignalStrip>
        </aside>
      </div>
    </div>
  );
}
