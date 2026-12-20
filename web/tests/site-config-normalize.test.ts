import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { normalizeSiteConfig } from "../features/site-config/services/site-config-normalize";

const FALLBACK = {
  tenantId: "tenant-1",
  establishmentId: "establishment-1",
  name: "Le Palmier",
  monogram: "LP",
};

describe("normalisation du document de site venu de l'API", () => {
  it("fusionne un document partiel avec les valeurs par défaut", () => {
    const config = normalizeSiteConfig(
      {
        identity: {
          name: "Palmier d'Or",
          tagline: "Cuisine du jour",
          contact: { phone: "+229 01 23 45 67 89", city: "Cotonou" },
          socials: { instagram: "https://instagram.com/palmier", inconnu: "non" },
        },
        hero: { title: "Bienvenue", ctaLabel: "Réserver" },
        theme: { themeId: "obsidian-champagne", typographyId: "georgia-dm" },
      },
      FALLBACK,
    );
    assert.equal(config.tenantId, FALLBACK.tenantId);
    assert.equal(config.establishmentId, FALLBACK.establishmentId);
    assert.equal(config.identity.name, "Palmier d'Or");
    assert.equal(config.identity.contact.phone, "+229 01 23 45 67 89");
    assert.deepEqual(config.identity.socials, {
      instagram: "https://instagram.com/palmier",
    });
    assert.equal(config.hero.title, "Bienvenue");
    assert.equal(config.hero.ctaLabel, "Réserver");
    assert.equal(config.theme.themeId, "obsidian-champagne");
    assert.equal(config.theme.typographyId, "georgia-dm");
    // Sections absentes : celles par défaut restent affichables.
    assert.ok(config.sections.length > 0);
  });

  it("ignore les identifiants inconnus et les champs invalides", () => {
    const config = normalizeSiteConfig(
      {
        templateId: "template-inconnu",
        theme: { themeId: "theme-inconnu", typographyId: "fonte-inconnue" },
        identity: { name: "x", logoPath: "", monogram: "ABCDEF" },
        hero: { title: "" },
      },
      FALLBACK,
    );
    assert.equal(config.templateId, "luxury-dining");
    assert.equal(config.theme.themeId, "pure-white-gold");
    assert.equal(config.theme.typographyId, "instrument-dm");
    assert.equal(config.identity.name, "Le Palmier");
    assert.equal(config.identity.logoPath, null);
    assert.equal(config.identity.monogram.length <= 4, true);
    assert.equal(config.hero.title, "Le Palmier");
  });

  it("dédoublonne et réordonne les sections", () => {
    const config = normalizeSiteConfig(
      {
        sections: [
          { id: "contact", visible: true, order: 5 },
          { id: "hero", visible: true, order: 2 },
          { id: "hero", visible: false, order: 0 },
          { id: "inconnue", visible: true, order: 1 },
        ],
      },
      FALLBACK,
    );
    assert.deepEqual(
      config.sections.map((section) => [section.id, section.order]),
      [
        ["hero", 0],
        ["contact", 1],
      ],
    );
  });

  it("revient aux valeurs par défaut si le document n'est pas un objet", () => {
    for (const input of [null, [], "texte", 42]) {
      const config = normalizeSiteConfig(input, FALLBACK);
      assert.equal(config.identity.name, "Le Palmier");
      assert.equal(config.templateId, "luxury-dining");
    }
  });
});
