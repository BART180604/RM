import Link from "next/link";
import { SystemNotice } from "@/shared/components/system-notice";

export default function NotFound() {
  return (
    <SystemNotice
      code="Erreur 404"
      title="Cette page n'existe pas."
      description="Le lien est peut-être incomplet, ou l'écran n'a pas encore été livré dans cet aperçu. Aucune donnée n'a été modifiée."
      actions={
        <>
          <Link
            href="/"
            className="inline-flex min-h-12 items-center justify-center rounded-pill bg-brand px-6 text-base font-semibold text-white transition-colors hover:bg-brand-strong"
          >
            Retour à la présentation
          </Link>
          <Link
            href="/fonctionnalites"
            className="inline-flex min-h-12 items-center justify-center rounded-pill border border-border bg-surface px-6 text-base font-semibold text-ink transition-colors hover:bg-surface-muted"
          >
            Voir les fonctionnalités
          </Link>
        </>
      }
    />
  );
}
