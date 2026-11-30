import type { Metadata } from "next";
import { JournalOverview } from "@/features/analytics";

export const metadata: Metadata = {
  title: "Rapports",
};

export default function ReportsPage() {
  return <JournalOverview />;
}
