"use client";

import { useEffect, useState } from "react";
import { XIcon } from "./icons";

/**
 * Enregistre la coquille hors ligne en production uniquement et propose
 * un rechargement quand une nouvelle version du worker est prête.
 * Le service worker ne met en cache que les pages et actifs ; les données
 * métier restent dans le stockage local de l'appareil.
 */
export function ServiceWorkerRegistration() {
  const [updateReady, setUpdateReady] = useState(false);

  useEffect(() => {
    if (!("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") {
      return;
    }

    let hasReloaded = false;
    const onControllerChange = () => {
      if (hasReloaded) {
        return;
      }
      hasReloaded = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);

    const watch = (registration: ServiceWorkerRegistration) => {
      if (registration.waiting && navigator.serviceWorker.controller) {
        setUpdateReady(true);
      }
      registration.addEventListener("updatefound", () => {
        const installing = registration.installing;
        installing?.addEventListener("statechange", () => {
          if (
            installing.state === "installed" &&
            navigator.serviceWorker.controller
          ) {
            setUpdateReady(true);
          }
        });
      });
    };

    void navigator.serviceWorker
      .register("/sw.js")
      .then(watch)
      .catch(() => {
        // Enregistrement impossible (navigation privée, contexte non sécurisé) :
        // l'application continue de fonctionner en ligne.
      });

    return () => {
      navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
    };
  }, []);

  if (!updateReady) {
    return null;
  }

  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-24 z-[58] flex items-start gap-3 border-2 border-ink bg-canvas p-3 shadow-[4px_4px_0_var(--sun-soft)] lg:bottom-6 lg:left-auto lg:right-6 lg:w-[22rem]"
    >
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[0.4rem] border border-ink/20 bg-brand-tint font-display text-sm text-brand">
        R
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-ink">Nouvelle version prête</p>
        <p className="mt-0.5 text-xs leading-5 text-ink-soft">
          Rechargez pour profiter des derniers écrans. Vos données locales restent en place.
        </p>
        <button
          type="button"
          onClick={() => {
            void navigator.serviceWorker.getRegistration().then((registration) => {
              registration?.waiting?.postMessage("SKIP_WAITING");
            });
          }}
          className="mt-2 inline-flex min-h-9 items-center rounded-pill bg-forest px-3.5 text-xs font-semibold text-white transition-colors hover:bg-forest-strong"
        >
          Recharger
        </button>
      </div>
      <button
        type="button"
        onClick={() => setUpdateReady(false)}
        aria-label="Plus tard"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-sage-pale"
      >
        <XIcon className="h-4 w-4" />
      </button>
    </div>
  );
}
