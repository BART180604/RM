import type { Metadata } from "next";
import { StaffMemberForm } from "@/features/staff";

export const metadata: Metadata = {
  title: "Ajouter une personne",
};

export default function StaffMemberNewPage() {
  return <StaffMemberForm />;
}
