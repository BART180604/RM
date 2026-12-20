import type { Metadata } from "next";
import { PublicCapabilities } from "@features/marketing/components/public-capabilities";

export const metadata: Metadata = {
  title: "Les écrans — Mijora",
  description:
    "Découvrez les espaces de Mijora : service, cuisine, caisse, équipe et suivi du restaurant.",
};

export default function CapabilitiesPage() {
  return <PublicCapabilities />;
}
