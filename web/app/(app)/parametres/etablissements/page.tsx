import type { Metadata } from "next";
import { EstablishmentsSettings } from "@/features/settings";

export const metadata: Metadata = {
  title: "Établissements",
};

export default function EstablishmentsSettingsPage() {
  return <EstablishmentsSettings />;
}
