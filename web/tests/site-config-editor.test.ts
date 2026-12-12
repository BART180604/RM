import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createDefaultSiteConfig } from "../features/site-config/services/site-config-defaults";
import {
  applySiteConfigPatch,
  publishReadiness,
  reorderSections,
  setSectionContent,
  setSectionVisibility,
} from "../features/site-config/services/site-config-editor";

const base = createDefaultSiteConfig({
  tenantId: "tenant-a",
  establishmentId: "etab-a",
  name: "Le Rive d'Or",
  monogram: "RD",
});

describe("éditeur de configuration du site", () => {
  it("fusionne une modification partielle sans perdre les autres champs", () => {
    const next = applySiteConfigPatch(base, {
      identity: {
        tagline: "Cuisine de la lagune",
        contact: { city: "Cotonou" },
        socials: { instagram: "https://instagram.com/rive" },
      },
      hero: { accent: "à la table du port" },
    });
    assert.equal(next.identity.name, "Le Rive d'Or");
    assert.equal(next.identity.tagline, "Cuisine de la lagune");
    assert.equal(next.identity.contact.city, "Cotonou");
    assert.equal(next.identity.contact.phone, null);
    assert.equal(next.identity.socials.instagram, "https://instagram.com/rive");
    assert.equal(next.hero.accent, "à la table du port");
    assert.equal(next.hero.title, base.hero.title);
  });

  it("refuse une modification qui rend le document invalide", () => {
    assert.throws(() => applySiteConfigPatch(base, { identity: { name: "" } }));
    assert.throws(() => applySiteConfigPatch(base, { theme: { themeId: "neon" } as never }));
  });

  it("réordonne toutes les sections, une seule fois", () => {
    const order = base.sections.map((section) => section.id).reverse();
    const next = reorderSections(base, order);
    assert.equal(next.sections.find((section) => section.id === order[0])?.order, 0);
    assert.equal(new Set(next.sections.map((section) => section.order)).size, base.sections.length);

    assert.throws(() => reorderSections(base, order.slice(1)));
    assert.throws(() => reorderSections(base, [...order.slice(1), order[1]]));
  });

  it("affiche ou masque une section", () => {
    const hidden = setSectionVisibility(base, "about", false);
    assert.equal(hidden.sections.find((section) => section.id === "about")?.visible, false);
    const shown = setSectionVisibility(hidden, "about");
    assert.equal(shown.sections.find((section) => section.id === "about")?.visible, true);
  });

  it("modifie le contenu d'une section sans toucher aux autres", () => {
    const edited = setSectionContent(base, "about", {
      title: "Notre maison",
      text: "Une histoire courte.",
    });
    const about = edited.sections.find((section) => section.id === "about");
    assert.equal(about?.content?.title, "Notre maison");
    assert.equal(about?.content?.text, "Une histoire courte.");
    assert.equal(edited.hero.title, base.hero.title);

    const cleared = setSectionContent(edited, "about", { text: "   " });
    const after = cleared.sections.find((section) => section.id === "about");
    assert.equal(after?.content?.title, "Notre maison");
    assert.equal(after?.content?.text, undefined);
  });

  it("liste ce qui manque avant publication", () => {
    const issues = publishReadiness(base);
    assert.equal(issues.ready, false);
    assert.equal(issues.issues.some((issue) => issue.includes("téléphone ou un e-mail")), true);

    const ready = publishReadiness(
      applySiteConfigPatch(base, {
        identity: { contact: { phone: "+229 01 00 00 00" } },
      }),
    );
    assert.deepEqual(ready, { ready: true, issues: [] });
  });

  it("refuse un lien social qui n'est pas http(s)", () => {
    const config = applySiteConfigPatch(base, {
      identity: { contact: { email: "contact@rive.test" }, socials: { website: "rive.test" } },
    });
    const readiness = publishReadiness(config);
    assert.equal(readiness.ready, false);
    assert.equal(readiness.issues.some((issue) => issue.includes("http(s)")), true);
  });
});
