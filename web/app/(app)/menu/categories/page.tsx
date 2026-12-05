import type { Metadata } from "next";
import { MenuCategories } from "@/features/catalog";

export const metadata: Metadata = {
  title: "Catégories de la carte",
};

export default function MenuCategoriesPage() {
  return <MenuCategories />;
}
