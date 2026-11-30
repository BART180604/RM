import type { Metadata } from "next";
import { StaffMemberEdit } from "@/features/staff";

export const metadata: Metadata = {
  title: "Corriger la fiche",
};

export default async function StaffMemberEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <StaffMemberEdit memberId={id} />;
}
