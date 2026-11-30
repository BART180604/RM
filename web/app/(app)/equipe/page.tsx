import type { Metadata } from "next";
import { TeamOverview } from "@/features/staff";

export const metadata: Metadata = {
  title: "Équipe",
};

export default function TeamPage() {
  return <TeamOverview />;
}
