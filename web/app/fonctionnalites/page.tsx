import type { Metadata } from "next";
import { PublicCapabilities } from "@features/marketing/components/public-capabilities";

export const metadata: Metadata = {
  title: "Fonctionnalités — RestauManager",
  description:
    "Inventaire des fonctions de l'aperçu RestauManager, avec leur état : aperçu local, à valider avec le pilote ou différé.",
};

export default function CapabilitiesPage() {
  return <PublicCapabilities />;
}
