import type { Metadata } from "next";
import { PublicHome } from "@features/marketing/components/public-home";

export const metadata: Metadata = {
  title: "RestauManager — Tenir le service sans perdre le fil",
  description:
    "Aperçu local de RestauManager : commandes, production, invendus, livraisons et caisse pour un restaurant. Données fictives, aucune écriture serveur.",
};

export default function HomePage() {
  return <PublicHome />;
}
