import type { Metadata } from "next";
import { RoleMatrix } from "@/features/staff";

export const metadata: Metadata = {
  title: "Rôles et permissions",
};

export default function RolesPage() {
  return <RoleMatrix />;
}
