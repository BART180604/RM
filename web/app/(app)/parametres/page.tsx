import type { Metadata } from "next";
import { SettingsOverview } from "@/features/settings";

export const metadata: Metadata = {
  title: "Paramètres",
};

export default function SettingsPage() {
  return <SettingsOverview />;
}
