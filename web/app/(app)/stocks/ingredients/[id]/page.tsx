import type { Metadata } from "next";
import { IngredientDetail } from "@/features/inventory";

export const metadata: Metadata = {
  title: "Fiche ingrédient",
};

export default async function IngredientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <IngredientDetail ingredientId={id} />;
}
