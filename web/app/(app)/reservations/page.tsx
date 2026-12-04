import type { Metadata } from "next";
import { ReservationsOverview } from "@/features/reservations";

export const metadata: Metadata = {
  title: "Réservations",
};

export default function ReservationsPage() {
  return <ReservationsOverview />;
}
