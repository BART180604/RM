import {
  clearLocalMenuImages,
  exportLocalMenuImages,
  localMenuImageTotalBytesKey,
  localMenuImagesUpdatedEvent,
} from "./local-menu-images";

/**
 * Registre unique des données conservées dans le navigateur.
 * Il sert à l'aide, à la page « Mes données » et aux politiques légales.
 * Aucune donnée n'est envoyée à un serveur : tout reste sur l'appareil.
 */
export type LocalDataStore = {
  key: string;
  label: string;
  purpose: string;
  personal: boolean;
};

export const localDataStores: LocalDataStore[] = [
  {
    key: "restaumanager.order-drafts",
    label: "Commandes préparées",
    purpose: "Brouillons de commandes et lignes copiées au moment de la saisie.",
    personal: true,
  },
  {
    key: "restaumanager.customer-records",
    label: "Clients",
    purpose: "Fiches clients : nom, téléphone, adresse et préférences.",
    personal: true,
  },
  {
    key: "restaumanager.staff-records",
    label: "Équipe",
    purpose: "Fiches des collaborateurs : nom, contact, rôle.",
    personal: true,
  },
  {
    key: "restaumanager.reservations",
    label: "Réservations",
    purpose: "Demandes de réservation, tables attribuées et historique.",
    personal: true,
  },
  {
    key: "restaumanager.dining-tables",
    label: "Tables de salle",
    purpose: "Tables créées, capacité et activation.",
    personal: false,
  },
  {
    key: "restaumanager.dining-zones",
    label: "Zones de salle",
    purpose: "Zones de la salle et leur ordre.",
    personal: false,
  },
  {
    key: "restaumanager.menu-items",
    label: "Carte · plats",
    purpose: "Plats, prix, disponibilité et photos choisies.",
    personal: false,
  },
  {
    key: "restaumanager.menu-categories",
    label: "Carte · catégories",
    purpose: "Catégories, ordre et ouverture.",
    personal: false,
  },
  {
    key: "restaumanager.menu-cards",
    label: "Carte · cartes distinctes",
    purpose: "Cartes du restaurant et contenu organisé par carte.",
    personal: false,
  },
  {
    key: "restaumanager.active-menu",
    label: "Carte · sélection active",
    purpose: "Dernière carte consultée sur cet appareil.",
    personal: false,
  },
  {
    key: "restaumanager.menu-images",
    label: "Carte · photos",
    purpose: "Photos des plats conservées dans IndexedDB sur cet appareil.",
    personal: false,
  },
  {
    key: "restaumanager.inventory-records",
    label: "Stocks et recettes",
    purpose: "Ingrédients, mouvements, comptages et recettes.",
    personal: false,
  },
  {
    key: "restaumanager.production-state",
    label: "Production",
    purpose: "Plans de production, lots préparés et déclarations de restant.",
    personal: false,
  },
  {
    key: "restaumanager.payment-records",
    label: "Paiements",
    purpose: "Encaissements et répartitions par moyen de paiement.",
    personal: true,
  },
  {
    key: "restaumanager.payment-corrections",
    label: "Corrections de paiement",
    purpose: "Annulations et remboursements tracés.",
    personal: true,
  },
  {
    key: "restaumanager.cash-sessions",
    label: "Sessions de caisse",
    purpose: "Ouverture, mouvements et clôtures de caisse.",
    personal: false,
  },
  {
    key: "restaumanager.expenses",
    label: "Dépenses",
    purpose: "Sorties de caisse enregistrées avec leur motif.",
    personal: false,
  },
  {
    key: "restaumanager.delivery-records",
    label: "Livraisons",
    purpose: "Livraisons préparées : destinataire, adresse et repère.",
    personal: true,
  },
  {
    key: "restaumanager.settings",
    label: "Paramètres",
    purpose: "Identité du restaurant, préférences, établissements.",
    personal: true,
  },
  {
    key: "restaumanager.onboarding",
    label: "Configuration initiale",
    purpose: "Réponses de la configuration guidée.",
    personal: true,
  },
  {
    key: "restaumanager.activity-log",
    label: "Journal d'activité",
    purpose: "Actions sensibles enregistrées sur cet appareil, avec auteur.",
    personal: true,
  },
  {
    key: "restaumanager.menu-featured",
    label: "Menu · vitrine",
    purpose: "Plats épinglés pour le carrousel de la page Menu.",
    personal: false,
  },
  {
    key: "restaumanager.storefront-cart",
    label: "Panier du site client",
    purpose: "Panier temporaire du site public, par restaurant, sur cet appareil.",
    personal: false,
  },
  {
    key: "restaumanager.site-appearance",
    label: "Apparence du site client",
    purpose: "Thème clair ou sombre choisi par le visiteur du site public.",
    personal: false,
  },
  {
    key: "restaumanager.theme",
    label: "Apparence",
    purpose: "Thème choisi (clair, sombre ou système) sur cet appareil.",
    personal: false,
  },
  {
    key: "restaumanager.shell-tour",
    label: "Visite guidée",
    purpose: "Étapes de découverte déjà vues sur cet appareil.",
    personal: false,
  },
];

export const cookieNoticeStorageKey = "restaumanager.cookie-notice.v1";

export type LocalDataSnapshot = {
  store: LocalDataStore;
  present: boolean;
  sizeBytes: number;
};

function matchingKeys(registryKey: string): string[] {
  const prefix = `${registryKey}.`;
  return Object.keys(window.localStorage).filter(
    (key) => key === registryKey || key.startsWith(prefix),
  );
}

export function snapshotLocalData(): LocalDataSnapshot[] {
  return localDataStores.map((store) => {
    const keys = matchingKeys(store.key);
    const storedBytes =
      store.key === "restaumanager.menu-images"
        ? Number(window.localStorage.getItem(localMenuImageTotalBytesKey) ?? 0)
        : 0;
    const sizeBytes = keys.reduce(
      (total, key) => total + new Blob([window.localStorage.getItem(key) ?? ""]).size,
      Number.isSafeInteger(storedBytes) && storedBytes > 0 ? storedBytes : 0,
    );
    return { store, present: keys.length > 0, sizeBytes };
  });
}

export function presentLocalDataKeys(): string[] {
  return snapshotLocalData()
    .filter((entry) => entry.present)
    .map((entry) => entry.store.key);
}

export async function exportLocalData(): Promise<string> {
  const stores: Record<string, unknown> = {};
  for (const store of localDataStores) {
    for (const key of matchingKeys(store.key)) {
      const raw = window.localStorage.getItem(key);
      if (raw === null) continue;
      try {
        stores[key] = JSON.parse(raw);
      } catch {
        stores[key] = raw;
      }
    }
  }
  const menuImages = await exportLocalMenuImages();
  if (menuImages.length > 0) {
    stores["restaumanager.menu-images.files"] = menuImages;
  }
  return JSON.stringify(
    {
      application: "RestauManager",
      exportedAt: new Date().toISOString(),
      note: "Export local. Aucune donnée n'a quitté cet appareil.",
      stores,
    },
    null,
    2,
  );
}

export async function clearLocalData(): Promise<string[]> {
  await clearLocalMenuImages();
  const removed: string[] = [];
  for (const store of localDataStores) {
    for (const key of matchingKeys(store.key)) {
      window.localStorage.removeItem(key);
      removed.push(key);
    }
  }
  return removed;
}

export function subscribeLocalData(onStoreChange: () => void): () => void {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(localMenuImagesUpdatedEvent, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(localMenuImagesUpdatedEvent, onStoreChange);
  };
}
