import type { Metadata } from "next";
import { HelpCenter } from "@/features/settings";

export const metadata: Metadata = {
  title: "Aide et support",
};

export default function HelpCenterPage() {
  return <HelpCenter />;
}
