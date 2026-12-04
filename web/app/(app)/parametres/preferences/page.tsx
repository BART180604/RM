import type { Metadata } from "next";
import { OperationalPreferences } from "@/features/settings";

export const metadata: Metadata = {
  title: "Préférences opérationnelles",
};

export default function PreferencesSettingsPage() {
  return <OperationalPreferences />;
}
