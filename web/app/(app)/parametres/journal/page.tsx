import type { Metadata } from "next";
import { ActivityJournal } from "@/features/settings";

export const metadata: Metadata = {
  title: "Journal d'activité",
};

export default function ActivityJournalPage() {
  return <ActivityJournal />;
}
