import Link from "next/link";
import type { ReactNode } from "react";

import { DemoNote, EditorialHeader } from "@/shared/components/ui";

export function SettingsPageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <EditorialHeader
      kicker="Paramètres · la maison"
      title={title}
      description={description}
      meta={<DemoNote />}
      action={
        <>
          {children}
          <Link href="/parametres" className="editorial-header__back">
            Tous les paramètres
          </Link>
        </>
      }
    />
  );
}
