import Link from "next/link";
import { SystemNotice } from "@/shared/components/system-notice";

export default function Forbidden() {
  return (
    <SystemNotice
      code="Accès refusé"
      title="Cette porte ne s'ouvre pas pour ce rôle."
      description="Vous n'avez pas l'autorisation de consulter cet écran. Aucune donnée n'a été affichée. Demandez au propriétaire du restaurant d'étendre votre rôle si ce travail fait partie de vos fonctions."
      actions={
        <Link
          href="/tableau-de-bord"
          className="inline-flex min-h-12 items-center justify-center rounded-pill bg-brand px-6 text-base font-semibold text-white transition-colors hover:bg-brand-strong"
        >
          Retour au tableau de bord
        </Link>
      }
    />
  );
}
