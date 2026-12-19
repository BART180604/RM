"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { cookieNoticeStorageKey } from "@/shared/utils/local-data";

function subscribeStorage(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  return () => window.removeEventListener("storage", onStoreChange);
}

function acknowledgedSnapshot(): boolean {
  try {
    return window.localStorage.getItem(cookieNoticeStorageKey) === "acknowledged";
  } catch {
    return false;
  }
}

/**
 * Bandeau informatif : le site ne dépose aucun cookie de suivi.
 * Aucun choix « accepter / refuser » n'est affiché s'il n'y a rien à consentir.
 */
export function CookieNotice() {
  const acknowledged = useSyncExternalStore(subscribeStorage, acknowledgedSnapshot, () => true);
  const [dismissed, setDismissed] = useState(false);

  function acknowledge() {
    try {
      window.localStorage.setItem(cookieNoticeStorageKey, "acknowledged");
    } catch {
      // Le bandeau reste informatif même si le stockage est indisponible.
    }
    setDismissed(true);
  }

  if (acknowledged || dismissed) return null;

  return (
    <aside
      aria-label="Information sur les cookies et le stockage local"
      className="fixed inset-x-4 bottom-20 z-50 mx-auto max-w-xl rounded-card border border-border/70 bg-surface p-4 shadow-float sm:bottom-6 sm:p-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink">Cookies et stockage local</p>
          <p className="mt-1 text-sm leading-6 text-ink">
            Aucun cookie de suivi n&apos;est déposé. Vos saisies restent dans le stockage
            local de cet appareil, et vous pouvez les effacer à tout moment.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Link
            href="/cookies"
            className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-forest-text underline decoration-brand underline-offset-4 hover:text-brand"
          >
            En savoir plus
          </Link>
          <button
            type="button"
            onClick={acknowledge}
            className="inline-flex min-h-11 items-center rounded-pill bg-forest px-5 text-sm font-semibold text-white transition-colors hover:bg-forest-strong"
          >
            Compris
          </button>
        </div>
      </div>
    </aside>
  );
}
