import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createDefaultSiteConfig } from "../features/site-config/services/site-config-defaults";
import {
  createDevSiteConfigRepository,
  devSiteConfigSeeds,
} from "../features/site-config/services/site-config-repository.dev";

describe("dépôt de configuration du site", () => {
  it("sert la version publiée et la version de travail séparément", async () => {
    const repository = createDevSiteConfigRepository(devSiteConfigSeeds);
    const published = await repository.getPublished("11111111-1111-4111-8111-111111111111");
    const draft = await repository.getDraft("11111111-1111-4111-8111-111111111111");
    assert.ok(published);
    assert.ok(draft);
    assert.equal(published?.status, "PUBLISHED");
    assert.notEqual(published?.document.hero.accent, draft?.document.hero.accent);
  });

  it("sert un site personnalisé avec brouillon et version publiée distincts", async () => {
    const repository = createDevSiteConfigRepository(devSiteConfigSeeds);
    const published = await repository.getPublished("33333333-3333-4333-8333-333333333333");
    const draft = await repository.getDraft("33333333-3333-4333-8333-333333333333");
    assert.equal(published?.document.identity.name, "Le Jardin d'Or");
    assert.equal(published?.document.theme.themeId, "pure-white-gold");
    assert.equal(published?.document.theme.accentOverride, "#2f6b4f");
    assert.equal(draft?.document.theme.themeId, "obsidian-champagne");
    assert.equal(draft?.document.theme.typographyId, "instrument-dm");
    assert.equal(draft?.document.theme.accentOverride, "#c7a66a");
  });

  it("permet un brouillon sans aucune version publiée", async () => {
    const repository = createDevSiteConfigRepository(devSiteConfigSeeds);
    assert.equal(await repository.getPublished("22222222-2222-4222-8222-222222222222"), null);
    const draft = await repository.getDraft("22222222-2222-4222-8222-222222222222");
    assert.ok(draft);
    assert.equal(draft?.status, "DRAFT");
  });

  it("isole les versions entre restaurants", async () => {
    const repository = createDevSiteConfigRepository(devSiteConfigSeeds);
    assert.equal(
      (await repository.getPublished("11111111-1111-4111-8111-111111111111"))?.document.tenantId,
      "11111111-1111-4111-8111-111111111111",
    );
    assert.equal(await repository.getPublished("22222222-2222-4222-8222-222222222222"), null);
    const versions = await repository.listVersions("22222222-2222-4222-8222-222222222222");
    assert.ok(versions.length > 0);
    assert.equal(
      versions.every((version) => version.document.tenantId === "22222222-2222-4222-8222-222222222222"),
      true,
    );
  });

  it("force le tenant du contexte à l'enregistrement", async () => {
    const repository = createDevSiteConfigRepository([]);
    const config = createDefaultSiteConfig({
      tenantId: "tenant-etranger",
      establishmentId: null,
      name: "Test",
      monogram: "T",
    });
    const saved = await repository.saveDraft("11111111-1111-4111-8111-111111111111", config, "dev-owner");
    assert.equal(saved.document.tenantId, "11111111-1111-4111-8111-111111111111");
    assert.equal(await repository.getDraft("tenant-etranger"), null);
  });

  it("publie le brouillon et restaure une version antérieure", async () => {
    const repository = createDevSiteConfigRepository([]);
    const config = createDefaultSiteConfig({
      tenantId: "tenant-a",
      establishmentId: null,
      name: "Maison A",
      monogram: "A",
    });
    await repository.saveDraft("tenant-a", config, "owner");
    const published = await repository.publish("tenant-a", "owner", "Mise en ligne");
    assert.equal(published.status, "PUBLISHED");
    assert.equal((await repository.getPublished("tenant-a"))?.id, published.id);

    const restored = await repository.restore("tenant-a", published.id, "owner");
    assert.equal(restored.status, "DRAFT");
    assert.equal(restored.document.identity.name, "Maison A");
  });

  it("refuse de publier sans brouillon et de restaurer une version étrangère", async () => {
    const repository = createDevSiteConfigRepository(devSiteConfigSeeds);
    await assert.rejects(() => repository.publish("tenant-inconnu", "owner", ""));
    await assert.rejects(() =>
      repository.restore("22222222-2222-4222-8222-222222222222", "site-version-rive-published", "owner"),
    );
  });
});
