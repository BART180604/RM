import type { Metadata } from "next";
import { MenuAvailability } from "@/features/catalog";

export const metadata: Metadata = {
  title: "Disponibilité de la carte",
};

export default function MenuAvailabilityPage() {
  return <MenuAvailability />;
}
