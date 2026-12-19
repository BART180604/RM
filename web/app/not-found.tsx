import Link from "next/link";
import { SystemNotice } from "@/shared/components/system-notice";

export default function NotFound() {
  return (
    <SystemNotice
      code="Erreur 404"
      title="Cette page a filé à la cuisine."
      description="Le lien est peut-être incomplet, ou l'écran n'existe pas encore. Rien n'a été modifié."
      actions={
        <>
          <Link
            href="/"
            className="inline-flex min-h-12 items-center justify-center rounded-pill bg-brand px-6 text-base font-semibold text-white transition-colors hover:bg-brand-strong"
          >
            Retour à l&apos;accueil
          </Link>
          <Link
            href="/fonctionnalites"
            className="inline-flex min-h-12 items-center justify-center rounded-pill border border-ink/20 bg-surface px-6 shadow-soft text-base font-semibold text-ink transition-colors hover:bg-sun-soft"
          >
            Voir les écrans
          </Link>
        </>
      }
    />
  );
}
