/**
 * ADAPTATEUR DE DÉVELOPPEMENT (en mémoire).
 *
 * Il existe uniquement pour faire tourner l'aperçu local tant que la tranche
 * API verticale est bloquée par DEC-06 / l'ERD. Ce n'est PAS une source de
 * vérité en production : il sera remplacé par un adaptateur API adossé à
 * PostgreSQL. Les données ci-dessous sont des exemples de démonstration,
 * jamais des données client réelles.
 */
import { createDefaultSiteConfig } from "./site-config-defaults";
import type { SiteConfigRepository } from "./site-config-repository";
import { parseSiteConfig } from "./site-config.schema";
import type { SiteConfig, SiteConfigVersion } from "../types/site-config.types";

const riveBase = createDefaultSiteConfig({
  tenantId: "11111111-1111-4111-8111-111111111111",
  establishmentId: "55555555-5555-4555-8555-555555555555",
  name: "Le Rive d'Or",
  monogram: "RD",
});

const rivePublished = parseSiteConfig({
  ...riveBase,
  identity: {
    ...riveBase.identity,
    tagline: "Cuisine de la lagune, service au comptoir.",
    description:
      "Une maison de service à Cotonou : produits frais, carte courte et décisions gardées par l'exploitant.",
    contact: {
      phone: "+229 01 00 00 00",
      email: null,
      address: "Boulevard de la Marina",
      city: "Cotonou",
    },
  },
  hero: {
    ...riveBase.hero,
    title: "Le Rive d'Or",
    accent: "à la table du port",
    description: "Une cuisine de marché, servie avec précision.",
    imagePath: "/images/chicken-braise-demo-plate.jpg",
  },
});

const riveDraft = parseSiteConfig({
  ...rivePublished,
  hero: {
    ...rivePublished.hero,
    title: "Le Rive d'Or",
    accent: "version de travail",
  },
});

const maquisBase = createDefaultSiteConfig({
  tenantId: "22222222-2222-4222-8222-222222222222",
  establishmentId: "66666666-6666-4666-8666-666666666666",
  name: "Maquis du Port",
  monogram: "MP",
});

const maquisDraft = parseSiteConfig({
  ...maquisBase,
  identity: {
    ...maquisBase.identity,
    tagline: "Le maquis du port, sans façon.",
    description: "Brouillon en cours : aucune version publiée pour ce restaurant.",
    contact: { phone: null, email: null, address: null, city: "Porto-Novo" },
  },
  hero: {
    ...maquisBase.hero,
    imagePath: "/images/menu-poisson-demo.jpg",
  },
  theme: {
    themeId: "obsidian-champagne",
    darkThemeId: null,
    followSystem: false,
    typographyId: "georgia-dm",
    accentOverride: null,
  },
});


const jardinBase = createDefaultSiteConfig({
  tenantId: "33333333-3333-4333-8333-333333333333",
  establishmentId: "44444444-4444-4444-8444-444444444444",
  name: "Le Jardin d'Or",
  monogram: "JD",
});

const jardinPublished = parseSiteConfig({
  ...jardinBase,
  identity: {
    ...jardinBase.identity,
    tagline: "Cuisine de saison, table de quartier.",
    description:
      "Une maison béninoise où la carte suit le marché : produits frais, sauces longues et service sans précipitation.",
    contact: {
      phone: "+229 01 23 45 67",
      email: "bonjour@jardin-dor.test",
      address: "Rue 12.045, Fidjrossè",
      city: "Cotonou",
    },
    socials: {
      instagram: "https://instagram.com/jardin-dor",
      facebook: "https://facebook.com/jardin-dor",
      whatsapp: "https://wa.me/22901234567",
    },
  },
  hero: {
    ...jardinBase.hero,
    title: "Le Jardin d'Or",
    accent: "au rythme du marché",
    description: "Une cuisine franche, des produits de saison et une salle qui respire.",
    ctaLabel: "Découvrir la carte",
    ctaHref: "#carte",
    imagePath: "/images/chicken-braise-demo-plate.jpg",
  },
  theme: {
    themeId: "pure-white-gold",
    darkThemeId: "obsidian-champagne",
    followSystem: true,
    typographyId: "georgia-dm",
    accentOverride: "#2f6b4f",
  },
  sections: [
    { id: "hero", visible: true, order: 0 },
    {
      id: "about",
      visible: true,
      order: 1,
      content: {
        title: "La maison",
        text: "Le Jardin d'Or ouvre sur le marché du matin : la carte change avec ce qui est beau et disponible.",
      },
    },
    {
      id: "menu-preview",
      visible: true,
      order: 2,
      content: {
        title: "La carte du jour",
        text: "Entrées fraîches, plats de la maison et desserts préparés sur place.",
      },
    },
    {
      id: "hours",
      visible: true,
      order: 3,
      content: {
        title: "Nos horaires",
        Lundi: "11 h – 15 h",
        Mardi: "11 h – 15 h",
        Mercredi: "11 h – 15 h · 18 h – 22 h",
        Jeudi: "11 h – 15 h · 18 h – 22 h",
        Vendredi: "11 h – 15 h · 18 h – 23 h",
        Samedi: "11 h – 23 h",
      },
    },
    {
      id: "contact",
      visible: true,
      order: 4,
      content: { title: "Nous trouver" },
    },
    {
      id: "order-cta",
      visible: true,
      order: 5,
      content: {
        title: "À emporter ou sur place ?",
        text: "Appelez la maison : la carte en ligne arrive bientôt.",
      },
    },
    { id: "featured", visible: false, order: 6 },
    { id: "gallery", visible: false, order: 7 },
  ],
  featuredItemIds: ["jardin-plat-poulet", "jardin-plat-attieke"],
  menu: { showPrices: true, showUnavailable: true },
});

const jardinDraft = parseSiteConfig({
  ...jardinPublished,
  hero: {
    ...jardinPublished.hero,
    accent: "version de travail",
  },
  theme: {
    ...jardinPublished.theme,
    themeId: "obsidian-champagne",
    typographyId: "instrument-dm",
    accentOverride: "#c7a66a",
  },
});

export const devSiteConfigSeeds: readonly SiteConfigVersion[] = [
  {
    id: "site-version-rive-draft",
    siteConfigId: "site-11111111-1111-4111-8111-111111111111",
    document: riveDraft,
    status: "DRAFT",
    note: "Travail en cours sur le hero",
    createdByUserId: "dev-owner-rive",
    createdAt: "2026-12-09T08:00:00.000Z",
  },
  {
    id: "site-version-rive-published",
    siteConfigId: "site-11111111-1111-4111-8111-111111111111",
    document: rivePublished,
    status: "PUBLISHED",
    note: "Mise en ligne initiale",
    createdByUserId: "dev-owner-rive",
    createdAt: "2026-12-08T17:30:00.000Z",
  },
  {
    id: "site-version-maquis-draft",
    siteConfigId: "site-22222222-2222-4222-8222-222222222222",
    document: maquisDraft,
    status: "DRAFT",
    note: "Première composition",
    createdByUserId: "dev-owner-maquis",
    createdAt: "2026-12-09T09:15:00.000Z",
  },
  {
    id: "site-version-jardin-draft",
    siteConfigId: "site-33333333-3333-4333-8333-333333333333",
    document: jardinDraft,
    status: "DRAFT",
    note: "Test de personnalisation (thème sombre, Instrument Serif, accent or)",
    createdByUserId: "dev-owner-jardin",
    createdAt: "2026-12-12T07:00:00.000Z",
  },
  {
    id: "site-version-jardin-published",
    siteConfigId: "site-33333333-3333-4333-8333-333333333333",
    document: jardinPublished,
    status: "PUBLISHED",
    note: "Mise en ligne initiale",
    createdByUserId: "dev-owner-jardin",
    createdAt: "2026-12-11T18:00:00.000Z",
  },
];

type TenantVersions = { versions: SiteConfigVersion[] };

export function createDevSiteConfigRepository(
  seeds: readonly SiteConfigVersion[] = [],
): SiteConfigRepository {
  const stores = new Map<string, TenantVersions>();
  let counter = 0;

  function storeFor(tenantId: string): TenantVersions {
    let store = stores.get(tenantId);
    if (!store) {
      store = { versions: [] };
      stores.set(tenantId, store);
    }
    return store;
  }

  function draftOf(tenantId: string): SiteConfigVersion | null {
    return storeFor(tenantId).versions.find((version) => version.status === "DRAFT") ?? null;
  }

  function publishedOf(tenantId: string): SiteConfigVersion | null {
    return storeFor(tenantId).versions.find((version) => version.status === "PUBLISHED") ?? null;
  }

  function nextId(tenantId: string, status: string): string {
    counter += 1;
    return `site-version-${tenantId}-${status.toLowerCase()}-${counter}`;
  }

  for (const seed of seeds) {
    storeFor(seed.document.tenantId).versions.push(seed);
  }

  async function saveDraft(
    tenantId: string,
    config: SiteConfig,
    actorId: string,
  ): Promise<SiteConfigVersion> {
    // Le tenant du document vient toujours du contexte serveur, jamais du client.
    const document = parseSiteConfig({ ...config, tenantId });
    const version: SiteConfigVersion = {
      id: nextId(tenantId, "draft"),
      siteConfigId: `site-${tenantId}`,
      document,
      status: "DRAFT",
      note: "",
      createdByUserId: actorId,
      createdAt: new Date().toISOString(),
    };
    storeFor(tenantId).versions.unshift(version);
    return version;
  }

  return {
    async getDraft(tenantId) {
      return draftOf(tenantId);
    },
    async getPublished(tenantId) {
      return publishedOf(tenantId);
    },
    saveDraft,
    async publish(tenantId, actorId, note) {
      const draft = draftOf(tenantId);
      if (!draft) {
        throw new Error("Aucun brouillon à publier pour ce restaurant");
      }
      const version: SiteConfigVersion = {
        ...draft,
        id: nextId(tenantId, "published"),
        status: "PUBLISHED",
        note,
        createdByUserId: actorId,
        createdAt: new Date().toISOString(),
      };
      storeFor(tenantId).versions.unshift(version);
      return version;
    },
    async restore(tenantId, versionId, actorId) {
      const found = storeFor(tenantId).versions.find((version) => version.id === versionId);
      if (!found) {
        throw new Error("Version introuvable pour ce restaurant");
      }
      return saveDraft(tenantId, found.document, actorId);
    },
    async listVersions(tenantId) {
      return [...storeFor(tenantId).versions];
    },
  };
}
