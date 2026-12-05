import type { Metadata } from "next";
import { ExportsCenter } from "@/features/analytics/components/exports-center";

export const metadata: Metadata = {
  title: "Exports",
  description: "Exports CSV générés sur cet appareil.",
};

export default function ExportsPage() {
  return <ExportsCenter />;
}
