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
  tenantId: "tenant-rive-dore",
  establishmentId: "etab-rive-dore",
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
  tenantId: "tenant-maquis-port",
  establishmentId: "etab-maquis-port",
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

export const devSiteConfigSeeds: readonly SiteConfigVersion[] = [
  {
    id: "site-version-rive-draft",
    siteConfigId: "site-tenant-rive-dore",
    document: riveDraft,
    status: "DRAFT",
    note: "Travail en cours sur le hero",
    createdByUserId: "dev-owner-rive",
    createdAt: "2026-12-09T08:00:00.000Z",
  },
  {
    id: "site-version-rive-published",
    siteConfigId: "site-tenant-rive-dore",
    document: rivePublished,
    status: "PUBLISHED",
    note: "Mise en ligne initiale",
    createdByUserId: "dev-owner-rive",
    createdAt: "2026-12-08T17:30:00.000Z",
  },
  {
    id: "site-version-maquis-draft",
    siteConfigId: "site-tenant-maquis-port",
    document: maquisDraft,
    status: "DRAFT",
    note: "Première composition",
    createdByUserId: "dev-owner-maquis",
    createdAt: "2026-12-09T09:15:00.000Z",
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
