import type { Metadata } from "next";
import { MenuItemDetail } from "@/features/catalog";

export const metadata: Metadata = {
  title: "Fiche plat",
};

export default async function MenuItemDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <MenuItemDetail itemId={id} />;
}
