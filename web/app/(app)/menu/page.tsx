import type { Metadata } from "next";
import { MenuOverview } from "@/features/catalog";

export const metadata: Metadata = {
  title: "Menu",
};

export default function MenuPage() {
  return <MenuOverview />;
}
