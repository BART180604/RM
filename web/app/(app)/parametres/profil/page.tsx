import type { Metadata } from "next";
import { ProfileSettings } from "@/features/settings";

export const metadata: Metadata = {
  title: "Profil utilisateur",
};

export default function ProfileSettingsPage() {
  return <ProfileSettings />;
}
