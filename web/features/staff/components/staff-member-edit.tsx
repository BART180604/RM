"use client";

import Link from "next/link";
import { useLocalStaff } from "@/features/staff/hooks/use-local-staff";
import { demoStaff } from "@/features/staff/services/demo-staff";
import { StaffMemberForm } from "@/features/staff/components/staff-member-form";
import { EmptyState } from "@/shared/components/ui";

export function StaffMemberEdit({ memberId }: { memberId: string }) {
  const local = useLocalStaff();
  const member = [...local, ...demoStaff].find((item) => item.id === memberId);

  if (!member) {
    return (
      <EmptyState
        title="Fiche introuvable"
        description="Cette fiche n'est pas disponible sur cet appareil."
        action={
          <Link
            href="/equipe"
            className="inline-flex min-h-11 items-center justify-center rounded-pill bg-terracotta px-5 text-sm font-semibold text-white"
          >
            Retour à l&apos;équipe
          </Link>
        }
      />
    );
  }

  return <StaffMemberForm member={member} />;
}
