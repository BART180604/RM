import type { Metadata } from "next";
import { RestaurantProfile } from "@/features/settings";

export const metadata: Metadata = {
  title: "Paramètres du restaurant",
};

export default function RestaurantSettingsPage() {
  return <RestaurantProfile />;
}
