import type { Metadata } from "next";
import { MenuOverview } from "@/features/catalog";

export const metadata: Metadata = {
  title: "La carte",
};

export default function MenuPage() {
  return <MenuOverview />;
}
