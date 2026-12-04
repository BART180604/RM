import type { Metadata } from "next";
import { ReservationForm } from "@/features/reservations";

export const metadata: Metadata = {
  title: "Nouvelle réservation",
};

export default function NewReservationPage() {
  return <ReservationForm />;
}
