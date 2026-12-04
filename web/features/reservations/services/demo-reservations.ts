import { buildStartsAt, serviceDate, addDays } from "./reservation-rules";
import type { DiningTable, DiningZone, Reservation } from "../types/reservations.types";

export const demoZones: DiningZone[] = [
  { id: "ZONE-SALLE", name: "Salle principale", note: "Tables près de la véranda." },
  { id: "ZONE-TERRASSE", name: "Terrasse", note: "Service extérieur, selon la météo." },
];

export const demoTables: DiningTable[] = [
  { id: "TABLE-01", name: "Table 1", zoneId: "ZONE-SALLE", capacity: 2, active: true, note: "Près de la fenêtre." },
  { id: "TABLE-02", name: "Table 2", zoneId: "ZONE-SALLE", capacity: 4, active: true, note: "" },
  { id: "TABLE-03", name: "Table 3", zoneId: "ZONE-SALLE", capacity: 4, active: true, note: "" },
  { id: "TABLE-04", name: "Table 4", zoneId: "ZONE-SALLE", capacity: 6, active: true, note: "Table familiale." },
  { id: "TABLE-05", name: "Table 5", zoneId: "ZONE-TERRASSE", capacity: 4, active: true, note: "" },
  { id: "TABLE-06", name: "Table 6", zoneId: "ZONE-TERRASSE", capacity: 2, active: true, note: "Petite table." },
];

function demoEvent(
  reservationId: string,
  label: string,
  detail: string,
  at: string,
): Reservation["history"][number] {
  return {
    id: `${reservationId}-history`,
    type: "CREATION",
    label,
    detail,
    author: "Démonstration",
    at,
  };
}

export function demoReservations(now: Date = new Date()): Reservation[] {
  const today = serviceDate(now);
  const tomorrow = addDays(today, 1);
  const yesterday = addDays(today, -1);

  return [
    {
      id: "RES-DEMO-01",
      customerName: "Mariam Adjamossi",
      customerPhone: "97123456",
      partySize: 2,
      startsAt: buildStartsAt(today, "12:30"),
      durationMinutes: 90,
      tableId: "TABLE-01",
      status: "CONFIRMEE",
      channel: "telephone",
      preferences: "Table calme si possible.",
      note: "Arrive avec un enfant.",
      createdAt: buildStartsAt(yesterday, "18:10"),
      updatedAt: buildStartsAt(yesterday, "18:12"),
      cancelledAt: null,
      cancelReason: null,
      origin: "demo",
      history: [
        demoEvent(
          "RES-DEMO-01",
          "Réservation confirmée",
          "Données fictives de démonstration : le repas du jour est confirmé.",
          buildStartsAt(yesterday, "18:12"),
        ),
      ],
    },
    {
      id: "RES-DEMO-02",
      customerName: "Service CNSS",
      customerPhone: "22997112233",
      partySize: 6,
      startsAt: buildStartsAt(today, "13:00"),
      durationMinutes: 120,
      tableId: "TABLE-04",
      status: "CONFIRMEE",
      channel: "whatsapp",
      preferences: "Deux plats sans piment.",
      note: "Repas de service, facture au nom du bureau.",
      createdAt: buildStartsAt(yesterday, "09:40"),
      updatedAt: buildStartsAt(yesterday, "09:40"),
      cancelledAt: null,
      cancelReason: null,
      origin: "demo",
      history: [
        demoEvent(
          "RES-DEMO-02",
          "Réservation confirmée",
          "Données fictives de démonstration : créneau confirmé par WhatsApp.",
          buildStartsAt(yesterday, "09:40"),
        ),
      ],
    },
    {
      id: "RES-DEMO-03",
      customerName: "Rachidath Bello",
      customerPhone: "95445566",
      partySize: 3,
      startsAt: buildStartsAt(today, "19:30"),
      durationMinutes: 90,
      tableId: null,
      status: "DEMANDEE",
      channel: "telephone",
      preferences: "Préfère la terrasse.",
      note: "Demande à confirmer par rappel.",
      createdAt: buildStartsAt(today, "08:15"),
      updatedAt: buildStartsAt(today, "08:15"),
      cancelledAt: null,
      cancelReason: null,
      origin: "demo",
      history: [
        demoEvent(
          "RES-DEMO-03",
          "Réservation enregistrée",
          "Données fictives de démonstration : demande reçue, aucune table attribuée.",
          buildStartsAt(today, "08:15"),
        ),
      ],
    },
    {
      id: "RES-DEMO-04",
      customerName: "Groupe Atelier Vodoun",
      customerPhone: "96001122",
      partySize: 4,
      startsAt: buildStartsAt(tomorrow, "12:00"),
      durationMinutes: 90,
      tableId: "TABLE-05",
      status: "CONFIRMEE",
      channel: "autre",
      preferences: "Terrasse.",
      note: "Groupe de passage.",
      createdAt: buildStartsAt(today, "10:05"),
      updatedAt: buildStartsAt(today, "10:05"),
      cancelledAt: null,
      cancelReason: null,
      origin: "demo",
      history: [
        demoEvent(
          "RES-DEMO-04",
          "Réservation confirmée",
          "Données fictives de démonstration : réservation de demain.",
          buildStartsAt(today, "10:05"),
        ),
      ],
    },
  ];
}
