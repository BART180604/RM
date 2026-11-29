import type { Metadata } from "next";
import { DashboardOverview } from "@features/analytics/components/dashboard-overview";

export const metadata: Metadata = {
  title: "Vue d'ensemble",
};

export default function DashboardPage() {
  return <DashboardOverview />;
}
