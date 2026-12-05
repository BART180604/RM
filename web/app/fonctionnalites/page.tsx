import type { Metadata } from "next";
import { PublicCapabilities } from "@features/marketing/components/public-capabilities";

export const metadata: Metadata = {
  title: "Les écrans — RestauManager",
  description:
    "Découvrez les espaces de RestauManager : service, cuisine, caisse, équipe et suivi du restaurant.",
};

export default function CapabilitiesPage() {
  return <PublicCapabilities />;
}
