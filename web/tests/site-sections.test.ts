import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createDefaultSiteConfig } from "../features/site-config/services/site-config-defaults";
import { storefrontNavigationLinks, visibleSections } from "../features/site-templates/services/site-sections";

const config = createDefaultSiteConfig({
  tenantId: "tenant-a",
  establishmentId: "etab-a",
  name: "Le Rive d'Or",
  monogram: "RD",
});

const supported = ["about", "menu-preview", "hours", "contact", "order-cta"] as const;

describe("sections du storefront", () => {
  it("ne garde que les sections visibles et gérées par le template", () => {
    const sections = visibleSections(config, supported);
    assert.deepEqual(
      sections.map((section) => section.id),
      ["about", "menu-preview", "contact"],
    );
  });

  it("respecte l'ordre choisi par l'exploitant", () => {
    const reordered = {
      ...config,
      sections: config.sections.map((section) =>
        section.id === "contact"
          ? { ...section, order: 0 }
          : section.id === "about"
            ? { ...section, order: 7 }
            : section,
      ),
    };
    assert.deepEqual(
      visibleSections(reordered, supported).map((section) => section.id),
      ["contact", "menu-preview", "about"],
    );
  });

  it("exclut une section masquée", () => {
    const hidden = {
      ...config,
      sections: config.sections.map((section) =>
        section.id === "about" ? { ...section, visible: false } : section,
      ),
    };
    assert.equal(
      visibleSections(hidden, supported).some((section) => section.id === "about"),
      false,
    );
  });

  it("propose une navigation en ancres vers la page d'accueil", () => {
    const links = storefrontNavigationLinks();
    assert.equal(links.length, 3);
    assert.equal(links.every((link) => link.href.startsWith("#")), true);
  });
});
