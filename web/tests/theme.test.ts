import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  parseThemePreference,
  resolveTheme,
  themeBootstrapScript,
  themeStorageKey,
} from "../shared/lib/theme";

describe("préférence de thème", () => {
  it("garde une valeur connue et retombe sur système", () => {
    assert.equal(parseThemePreference("light"), "light");
    assert.equal(parseThemePreference("dark"), "dark");
    assert.equal(parseThemePreference("system"), "system");
    assert.equal(parseThemePreference(null), "system");
    assert.equal(parseThemePreference("sepia"), "system");
  });

  it("résout le mode système selon l'appareil", () => {
    assert.equal(resolveTheme("system", true), "dark");
    assert.equal(resolveTheme("system", false), "light");
    assert.equal(resolveTheme("light", true), "light");
    assert.equal(resolveTheme("dark", false), "dark");
  });

  it("le script d'amorçage lit la même clé que le service", () => {
    assert.equal(themeBootstrapScript.includes(themeStorageKey), true);
    assert.equal(themeBootstrapScript.includes("prefers-color-scheme: dark"), true);
  });
});
