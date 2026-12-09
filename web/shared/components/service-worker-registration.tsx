"use client";

import { useEffect } from "react";

/**
 * Enregistre la coquille hors ligne en production uniquement.
 * Le service worker ne met en cache que les pages et actifs ; les données
 * métier restent dans le stockage local de l'appareil.
 */
export function ServiceWorkerRegistration() {
  useEffect(() => {
    if (!("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") {
      return;
    }
    void navigator.serviceWorker.register("/sw.js").catch(() => {
      // Enregistrement impossible (navigation privée, contexte non sécurisé) :
      // l'application continue de fonctionner en ligne.
    });
  }, []);

  return null;
}
