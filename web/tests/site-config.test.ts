import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createDefaultSiteConfig } from "../features/site-config/services/site-config-defaults";
import { parseSiteConfig } from "../features/site-config/services/site-config.schema";

const base = createDefaultSiteConfig({
  tenantId: "tenant-a",
  establishmentId: "etab-a",
  name: "Le Rive d'Or",
  monogram: "RD",
});

describe("configuration du site", () => {
  it("produit une configuration par défaut valide et complète", () => {
    const parsed = parseSiteConfig(base);
    assert.equal(parsed.sections.length, 8);
    assert.equal(parsed.sections.filter((section) => section.visible).length, 5);
    assert.equal(new Set(parsed.sections.map((section) => section.order)).size, 8);
    assert.equal(parsed.templateId, "luxury-dining");
    assert.equal(parsed.theme.themeId, "pure-white-gold");
    assert.equal(parsed.theme.darkThemeId, "obsidian-champagne");
    assert.equal(parsed.theme.followSystem, true);
  });

  it("refuse un champ injecté hors du document", () => {
    assert.throws(() => parseSiteConfig({ ...base, published: true }));
  });

  it("refuse un template, un thème ou une typographie inconnus", () => {
    assert.throws(() => parseSiteConfig({ ...base, templateId: "brutalist" }));
    assert.throws(() =>
      parseSiteConfig({ ...base, theme: { ...base.theme, themeId: "neon" } }),
    );
    assert.throws(() =>
      parseSiteConfig({ ...base, theme: { ...base.theme, typographyId: "comic" } }),
    );
  });

  it("refuse une section dupliquée", () => {
    assert.throws(() =>
      parseSiteConfig({
        ...base,
        sections: [...base.sections, { id: "hero", visible: true, order: 7 }],
      }),
    );
  });

  it("refuse deux sections au même ordre", () => {
    assert.throws(() =>
      parseSiteConfig({
        ...base,
        sections: base.sections.map((section, index) =>
          index === 1 ? { ...section, order: 0 } : section,
        ),
      }),
    );
  });

  it("refuse un accent qui n'est pas une couleur hexadécimale", () => {
    assert.throws(() =>
      parseSiteConfig({ ...base, theme: { ...base.theme, accentOverride: "rouge" } }),
    );
    assert.equal(
      parseSiteConfig({ ...base, theme: { ...base.theme, accentOverride: "#123456" } }).theme
        .accentOverride,
      "#123456",
    );
  });

  it("refuse un identifiant vide ou un établissement non renseigné", () => {
    assert.throws(() => parseSiteConfig({ ...base, tenantId: "" }));
    assert.throws(() => parseSiteConfig({ ...base, establishmentId: undefined }));
  });

  it("accepte un établissement absent pour un site sans salle", () => {
    const parsed = parseSiteConfig({ ...base, establishmentId: null });
    assert.equal(parsed.establishmentId, null);
  });
});
