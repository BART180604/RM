import type { Metadata } from "next";
import { RecipeLedger } from "@/features/inventory";

export const metadata: Metadata = {
  title: "Recettes",
};

export default function RecipesPage() {
  return <RecipeLedger />;
}
