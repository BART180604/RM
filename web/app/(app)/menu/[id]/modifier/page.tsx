import type { Metadata } from "next";
import { MenuItemEdit } from "@/features/catalog";

export const metadata: Metadata = {
  title: "Corriger un plat",
};

export default async function MenuItemEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <MenuItemEdit itemId={id} />;
}
