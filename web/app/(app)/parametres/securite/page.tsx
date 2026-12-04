import type { Metadata } from "next";
import { SecuritySettings } from "@/features/settings";

export const metadata: Metadata = {
  title: "Sécurité et sessions",
};

export default function SecuritySettingsPage() {
  return <SecuritySettings />;
}
