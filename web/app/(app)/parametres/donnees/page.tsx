import type { Metadata } from "next";
import { DataSettings } from "@/features/settings";

export const metadata: Metadata = {
  title: "Mes données",
};

export default function DataPage() {
  return <DataSettings />;
}
