import type { Metadata } from "next";
import { MenuItemForm } from "@/features/catalog";

export const metadata: Metadata = {
  title: "Nouveau plat",
};

export default function NewMenuItemPage() {
  return <MenuItemForm />;
}
