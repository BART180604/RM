import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  resolveSiteTheme,
  themeToCssVariables,
} from "../features/site-themes/services/site-theme";
import { parseSiteAppearance } from "../features/site-themes/services/site-appearance";
import { themeRegistry } from "../features/site-themes/services/theme-registry";
import { typographyRegistry } from "../features/site-themes/services/typography-registry";
import {
  siteThemeIds,
  typographyIds,
} from "../features/site-config/types/site-config.types";

describe("thèmes du site", () => {
  it("chaque identifiant validé possède une implémentation", () => {
    assert.deepEqual(Object.keys(themeRegistry).sort(), [...siteThemeIds].sort());
    assert.deepEqual(Object.keys(typographyRegistry).sort(), [...typographyIds].sort());
  });

  it("chaque thème n'annonce que des typographies existantes", () => {
    for (const theme of Object.values(themeRegistry)) {
      assert.ok(theme.typographyIds.length > 0);
      for (const id of theme.typographyIds) {
        assert.ok(typographyRegistry[id]);
      }
    }
  });

  it("convertit un thème en variables CSS, sans hex dans les composants", () => {
    const variables = themeToCssVariables(
      themeRegistry["pure-white-gold"],
      typographyRegistry["instrument-dm"],
    );
    assert.equal(variables["--site-canvas"], "#ffffff");
    assert.equal(variables["--site-ink"], "#202020");
    assert.equal(variables["--site-accent"], "#c7a66a");
    assert.match(variables["--site-font-display"], /instrument-serif/i);
    assert.match(variables["--site-font-body"], /DM Sans|font-dm-sans/);

    const dark = themeToCssVariables(
      themeRegistry["obsidian-champagne"],
      typographyRegistry["georgia-dm"],
    );
    assert.equal(dark["--site-canvas"], "#151515");
    assert.equal(dark["--site-ink"], "#faf9f6");
    assert.match(dark["--site-font-display"], /Georgia/);
  });

  it("applique l'accent du restaurant en complément du thème", () => {
    const base = themeToCssVariables(
      themeRegistry["pure-white-gold"],
      typographyRegistry["instrument-dm"],
    );
    assert.equal(base["--site-accent"], "#c7a66a");

    const custom = themeToCssVariables(
      themeRegistry["pure-white-gold"],
      typographyRegistry["instrument-dm"],
      "#123456",
    );
    assert.equal(custom["--site-accent"], "#123456");
    assert.match(custom["--site-accent-strong"], /#123456/);
    assert.match(custom["--site-accent-soft"], /#123456/);
  });

  it("garde l'apparence choisie par le visiteur ou retombe sur le thème", () => {
    assert.equal(parseSiteAppearance("dark", "light"), "dark");
    assert.equal(parseSiteAppearance("light", "dark"), "light");
    assert.equal(parseSiteAppearance(null, "light"), "light");
    assert.equal(parseSiteAppearance("sepia", "dark"), "dark");
  });

  it("retombe sur le thème et la typographie par défaut", () => {
    const fallback = resolveSiteTheme("inconnu" as never, "inconnu" as never);
    assert.equal(fallback.theme.id, "pure-white-gold");
    assert.equal(fallback.typography.id, "instrument-dm");
  });
});
