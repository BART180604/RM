import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { SiteConfig } from "../features/site-config/types/site-config.types";
import {
  buildRestaurantJsonLd,
  serializeJsonLd,
} from "../features/storefront/services/site-seo";

function config(overrides: Partial<SiteConfig> = {}): SiteConfig {
  return {
    tenantId: "tenant-1",
    establishmentId: null,
    identity: {
      name: "Le Palmier",
      tagline: "Cuisine de saison",
      description: "Une table simple et généreuse.",
      logoPath: "/images/logo.png",
      monogram: "LP",
      contact: {
        phone: "+229 01 23 45 67 89",
        email: "bonjour@le-palmier.test",
        address: "Rue du marché",
        city: "Cotonou",
      },
      socials: { instagram: "https://instagram.com/le-palmier", facebook: "" },
    },
    hero: {
      eyebrow: "",
      title: "Bienvenue",
      accent: "",
      description: "",
      ctaLabel: "Voir la carte",
      ctaHref: "/menu",
      imagePath: null,
    },
    templateId: "luxury-dining",
    theme: {
      themeId: "pure-white-gold",
      darkThemeId: null,
      followSystem: false,
      typographyId: "instrument-dm",
      accentOverride: null,
    },
    sections: [],
    featuredItemIds: [],
    menu: { showPrices: true, showUnavailable: false },
    ...overrides,
  };
}

describe("SEO du site public", () => {
  it("décrit le restaurant avec des URL absolues", () => {
    const jsonLd = buildRestaurantJsonLd(
      config(),
      "Tenant Palmier",
      "le-palmier",
      "https://app.restaumanager.test/",
    );
    assert.equal(jsonLd["@type"], "Restaurant");
    assert.equal(jsonLd.name, "Le Palmier");
    assert.equal(jsonLd.url, "https://app.restaumanager.test/r/le-palmier");
    assert.equal(jsonLd.hasMenu, "https://app.restaumanager.test/r/le-palmier/menu");
    assert.equal(
      jsonLd.acceptsReservations,
      "https://app.restaumanager.test/r/le-palmier/reservation",
    );
    assert.equal(jsonLd.image, "https://app.restaumanager.test/images/logo.png");
    assert.deepEqual(jsonLd.sameAs, ["https://instagram.com/le-palmier"]);
    assert.deepEqual(jsonLd.address, {
      "@type": "PostalAddress",
      streetAddress: "Rue du marché",
      addressLocality: "Cotonou",
    });
  });

  it("retombe sur le nom du tenant et ignore les images non publiques", () => {
    const jsonLd = buildRestaurantJsonLd(
      config({
        identity: {
          ...config().identity,
          name: "",
          logoPath: "blob:http://localhost/123",
        },
      }),
      "Tenant Palmier",
      "le-palmier",
      "https://app.restaumanager.test",
    );
    assert.equal(jsonLd.name, "Tenant Palmier");
    assert.equal(jsonLd.image, undefined);
  });

  it("neutralise la fermeture de balise dans le JSON embarqué", () => {
    const serialized = serializeJsonLd({ name: "</script><script>alert(1)</script>" });
    assert.equal(serialized.includes("</script>"), false);
    assert.equal(serialized.includes("\\u003c"), true);
  });
});
