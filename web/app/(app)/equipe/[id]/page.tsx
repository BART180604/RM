import type { Metadata } from "next";
import { StaffMemberDetail } from "@/features/staff";

export const metadata: Metadata = {
  title: "Fiche collaborateur",
};

export default async function StaffMemberPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <StaffMemberDetail memberId={id} />;
}
