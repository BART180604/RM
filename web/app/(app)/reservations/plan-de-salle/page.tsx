import type { Metadata } from "next";
import { FloorPlan } from "@/features/reservations";

export const metadata: Metadata = {
  title: "Plan de salle",
};

export default function FloorPlanPage() {
  return <FloorPlan />;
}
