"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { useLocalDiningRoom, useLocalReservations } from "../hooks/use-local-reservations";
import { demoReservations, demoTables, demoZones } from "../services/demo-reservations";
import { saveReservation } from "../services/local-reservations";
import {
  availableTables,
  buildStartsAt,
  channelLabel,
  createReservation,
  defaultReservationDurationMinutes,
  formatPhone,
  hasErrors,
  serviceDate,
  timeFromStartsAt,
  updateReservation,
  validateReservationDraft,
} from "../services/reservation-rules";
import type { Reservation, ReservationChannel, ReservationDraftInput, ReservationErrors } from "../types/reservations.types";
import { recordActivity } from "@/shared/utils/local-activity";
import { AlertIcon, ArrowRightIcon, CalendarIcon } from "@/shared/components/icons";
import {
  ConsentField,
  EmptyState,
  LedgerField,
  LedgerSection,
  SelectField,
  SignalStrip,
  TextAreaField,
  TextField,
} from "@/shared/components/ui";

const channelOptions: { value: ReservationChannel; label: string }[] = [
  { value: "telephone", label: channelLabel("telephone") },
  { value: "whatsapp", label: channelLabel("whatsapp") },
  { value: "sur-place", label: channelLabel("sur-place") },
  { value: "autre", label: channelLabel("autre") },
];

function draftFromReservation(reservation: Reservation): ReservationDraftInput {
  return {
    customerName: reservation.customerName,
    customerPhone: formatPhone(reservation.customerPhone),
    partySize: String(reservation.partySize),
    date: serviceDate(reservation.startsAt),
    time: timeFromStartsAt(reservation.startsAt),
    durationMinutes: String(reservation.durationMinutes),
    channel: reservation.channel,
    tableId: reservation.tableId ?? "",
    preferences: reservation.preferences,
    note: reservation.note,
  };
}

function emptyDraft(now: Date): ReservationDraftInput {
  return {
    customerName: "",
    customerPhone: "",
    partySize: "2",
    date: serviceDate(now),
    time: "19:00",
    durationMinutes: String(defaultReservationDurationMinutes),
    channel: "telephone",
    tableId: "",
    preferences: "",
    note: "",
  };
}

export function ReservationForm({ reservationId }: { reservationId?: string }) {
  const router = useRouter();
  const localReservations = useLocalReservations();
  const { tables: localTables } = useLocalDiningRoom();
  const demo = useMemo(() => demoReservations(), []);
  const reservation = reservationId
    ? localReservations.find((item) => item.id === reservationId)
    : undefined;

  const [draft, setDraft] = useState<ReservationDraftInput>(() =>
    reservation ? draftFromReservation(reservation) : emptyDraft(new Date()),
  );
  const [errors, setErrors] = useState<ReservationErrors>({});
  const [formError, setFormError] = useState("");
  const [consent, setConsent] = useState(false);
  const [consentError, setConsentError] = useState("");

  const tables = useMemo(() => [...localTables, ...demoTables], [localTables]);
  const zones = useMemo(() => [...demoZones], []);
  const existing = useMemo(
    () => [...localReservations, ...demo].filter((item) => item.id !== reservationId),
    [localReservations, demo, reservationId],
  );
  const slot = (() => {
    try {
      return {
        startsAt: buildStartsAt(draft.date, draft.time),
        durationMinutes: Number(draft.durationMinutes) || defaultReservationDurationMinutes,
      };
    } catch {
      return { startsAt: new Date().toISOString(), durationMinutes: defaultReservationDurationMinutes };
    }
  })();
  const freeTables = availableTables(
    tables,
    existing,
    slot,
    Number(draft.partySize) || 0,
    reservationId,
  );

  if (reservationId && !reservation) {
    return (
      <EmptyState
        icon={<CalendarIcon className="h-8 w-8" />}
        title="Réservation introuvable"
        description="Une réservation d'exemple ne se modifie pas. Ouvrez le registre ou créez une nouvelle demande."
        action={
          <Link
            href="/reservations"
            className="inline-flex min-h-11 items-center rounded-pill bg-forest px-5 text-sm font-semibold text-white"
          >
            Retour aux réservations
          </Link>
        }
      />
    );
  }

  function update(field: keyof ReservationDraftInput, value: string) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors({});
    setFormError("");
    if (!consent) {
      setConsentError("Cochez cette case pour enregistrer la demande.");
      return;
    }
    setConsentError("");
    const context = {
      now: new Date(),
      author: "Propriétaire",
      tables,
      existing,
      excludeId: reservationId,
    };
    try {
      if (reservation) {
        const updated = updateReservation({ reservation, input: draft, context });
        saveReservation(updated);
        recordActivity({
          actor: "Propriétaire",
          action: "Réservation modifiée",
          targetType: "RESERVATION",
          targetId: updated.id,
          detail: `${updated.customerName} · ${updated.partySize} couverts.`,
        });
        router.push(`/reservations/${updated.id}`);
        return;
      }
      const created = createReservation({ input: draft, context });
      saveReservation(created);
      recordActivity({
        actor: "Propriétaire",
        action: "Réservation enregistrée",
        targetType: "RESERVATION",
        targetId: created.id,
        detail: `${created.customerName} · ${created.partySize} couverts, demande à confirmer.`,
      });
      router.push(`/reservations/${created.id}`);
    } catch (caught) {
      const validation = validateReservationDraft(draft, context);
      if (hasErrors(validation)) {
        setErrors(validation);
      }
      setFormError(caught instanceof Error ? caught.message : "La réservation n'a pas pu être enregistrée.");
    }
  }

  const zoneOf = (zoneId: string) => zones.find((zone) => zone.id === zoneId)?.name ?? "Salle";

  return (
    <div className="space-y-10">
      <header className="grid gap-6 border-b-2 border-ink pb-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <p className="eyebrow text-brand page-reveal__item" style={{ animationDelay: "60ms" }}>Réservation · RES-02</p>
          <h1 className="mt-2 font-display text-4xl leading-tight text-ink sm:text-5xl page-reveal__item" style={{ animationDelay: "130ms" }}>
            {reservation ? "Corriger une demande sans effacer son histoire." : "Prendre une réservation sans imposer de table."}
          </h1>
          <p className="mt-4 max-w-2xl text-sm text-ink-soft page-reveal__item" style={{ animationDelay: "200ms" }}>
            Une demande peut rester sans table. L&apos;attribution d&apos;une table reste une
            décision du restaurateur, jamais une affectation automatique.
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

      {formError ? (
        <div role="alert" className="flex gap-3 border-l-4 border-danger bg-danger-surface px-4 py-3">
          <AlertIcon className="mt-0.5 h-5 w-5 text-danger-ink" />
          <div>
            <p className="font-semibold text-danger-ink">Réservation refusée.</p>
            <p className="mt-1 text-sm text-ink">{formError}</p>
          </div>
        </div>
      ) : null}

      <form onSubmit={submit} className="grid gap-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(18rem,0.8fr)]">
        <div className="space-y-10">
          <LedgerSection
            index="01"
            eyebrow="Client"
            title="Qui vient, et comment le joindre"
            description="Le téléphone reste le moyen le plus fiable pour confirmer ou prévenir d'un retard."
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                id="reservation-name"
                label="Nom du client"
                value={draft.customerName}
                onChange={(event) => update("customerName", event.target.value)}
                placeholder="Nom et prénom, ou nom du service"
                error={errors.customerName}
                required
              />
              <TextField
                id="reservation-phone"
                label="Téléphone"
                inputMode="tel"
                value={draft.customerPhone}
                onChange={(event) => update("customerPhone", event.target.value)}
                placeholder="97 12 34 56"
                hint="Un numéro à 8 chiffres suffit."
                error={errors.customerPhone}
                required
              />
              <SelectField
                id="reservation-channel"
                label="Canal de la demande"
                value={draft.channel}
                onChange={(event) => update("channel", event.target.value as ReservationChannel)}
                options={channelOptions}
                error={errors.channel}
              />
              <TextField
                id="reservation-party"
                label="Couverts"
                type="number"
                inputMode="numeric"
                min={1}
                max={40}
                step={1}
                value={draft.partySize}
                onChange={(event) => update("partySize", event.target.value)}
                error={errors.partySize}
                required
              />
            </div>
          </LedgerSection>

          <LedgerSection
            index="02"
            eyebrow="Créneau"
            title="Quand la table est attendue"
            description="La durée sert uniquement à repérer les chevauchements ; elle reste modifiable."
          >
            <div className="grid gap-5 sm:grid-cols-3">
              <TextField
                id="reservation-date"
                label="Date"
                type="date"
                value={draft.date}
                onChange={(event) => update("date", event.target.value)}
                error={errors.date}
                required
              />
              <TextField
                id="reservation-time"
                label="Heure"
                type="time"
                value={draft.time}
                onChange={(event) => update("time", event.target.value)}
                error={errors.time}
                required
              />
              <TextField
                id="reservation-duration"
                label="Durée (minutes)"
                type="number"
                inputMode="numeric"
                min={30}
                max={300}
                step={15}
                value={draft.durationMinutes}
                onChange={(event) => update("durationMinutes", event.target.value)}
                error={errors.durationMinutes}
                hint="Par tranches de 15 minutes."
                required
              />
            </div>
          </LedgerSection>

          <LedgerSection
            index="03"
            eyebrow="Table et attention"
            title="Attribuer seulement si la table convient"
            description={
              freeTables.length > 0
                ? "Les tables proposées sont actives, assez grandes et libres sur ce créneau."
                : "Aucune table libre pour ce nombre de couverts. La demande peut rester sans table."
            }
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <SelectField
                id="reservation-table"
                label="Table"
                value={draft.tableId}
                onChange={(event) => update("tableId", event.target.value)}
                error={errors.tableId}
                options={[
                  { value: "", label: "Sans table pour l'instant" },
                  ...freeTables.map((table) => ({
                    value: table.id,
                    label: `${table.name} · ${zoneOf(table.zoneId)} · ${table.capacity} couverts`,
                  })),
                ]}
                hint="Une table déjà occupée sur ce créneau n'apparaît pas."
              />
              <div className="border-l-2 border-l-brand pl-4">
                <p className="eyebrow text-brand">Tables libres</p>
                <p className="mt-2 font-display text-3xl text-ink">{freeTables.length}</p>
                <p className="mt-2 text-xs text-ink-soft">
                  Capacité totale libre :{" "}
                  {freeTables.reduce((total, table) => total + table.capacity, 0)} couverts.
                </p>
              </div>
            </div>
            <div className="mt-5 grid gap-5">
              <TextAreaField
                id="reservation-preferences"
                label="Préférences"
                value={draft.preferences}
                onChange={(event) => update("preferences", event.target.value)}
                placeholder="Terrasse, table calme, chaise haute, allergies déclarées…"
                error={errors.preferences}
              />
              <TextAreaField
                id="reservation-note"
                label="Note interne"
                value={draft.note}
                onChange={(event) => update("note", event.target.value)}
                placeholder="Contexte utile au service, sans donnée sensible inutile."
                error={errors.note}
              />
            </div>
          </LedgerSection>

          <ConsentField
            id="reservation-consent"
            checked={consent}
            onChange={(checked) => {
              setConsent(checked);
              if (checked) setConsentError("");
            }}
            purpose="gérer cette réservation (nom, téléphone, date et préférences)"
            error={consentError}
          />

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-ink pt-5">
            <p className="text-xs text-ink-soft">
              Aucun message n&apos;est envoyé au client depuis cet écran.
            </p>
            <button
              type="submit"
              className="inline-flex min-h-12 items-center justify-center rounded-pill bg-terracotta px-6 py-3 text-sm font-semibold text-white shadow-float transition-colors hover:bg-terracotta-strong"
            >
              {reservation ? "Enregistrer la correction" : "Enregistrer la demande"}
            </button>
          </div>
        </div>

        <aside className="space-y-8">
          <LedgerSection index="04" eyebrow="Repère" title="Ce que cette demande ne fait pas">
            <dl>
              <LedgerField label="Confirmation client" value="Non envoyée" detail="Aucun SMS ni WhatsApp simulé." />
              <LedgerField label="Table" value={draft.tableId ? "Attribuée" : "Non attribuée"} detail="Modifiable depuis la fiche." />
              <LedgerField label="Suppression" value="Jamais" detail="Une annulation conserve la demande et son motif." />
            </dl>
          </LedgerSection>

          <SignalStrip label="Salle facultative" tone="neutral">
            Si l&apos;activité ne reçoit pas de clients sur place, ce registre peut rester vide sans
            bloquer les commandes, la production ou les livraisons.
          </SignalStrip>
        </aside>
      </form>
    </div>
  );
}
