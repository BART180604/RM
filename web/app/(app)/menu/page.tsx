import type { Metadata } from "next";
import { MenuOverview } from "@/features/catalog";

export const metadata: Metadata = {
  title: "Carte et catalogue",
};

export default function MenuPage() {
  return <MenuOverview />;
}
