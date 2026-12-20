import type { Metadata } from "next";
import { PublicHome } from "@features/marketing/components/public-home";

export const metadata: Metadata = {
  title: "Mijora — Le service file droit",
  description:
    "Commandes, production, invendus, livraisons et caisse dans une application de restaurant pensée pour le téléphone.",
};

export default function HomePage() {
  return <PublicHome />;
}
