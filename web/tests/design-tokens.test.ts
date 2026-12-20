import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");

function tokenBlock(selector: string): Record<string, string> {
  const marker = `${selector} {`;
  const start = css.indexOf(marker);
  assert.ok(start >= 0, `bloc introuvable : ${selector}`);
  const open = start + marker.length;
  const end = css.indexOf("}", open);
  const tokens: Record<string, string> = {};
  const body = css.slice(open, end).replace(/\/\*[\s\S]*?\*\//g, "");
  for (const declaration of body.split(";")) {
    const colon = declaration.indexOf(":");
    if (colon < 0) continue;
    const name = declaration.slice(0, colon).trim();
    if (name.startsWith("--")) {
      tokens[name] = declaration.slice(colon + 1).trim();
    }
  }
  return tokens;
}

function ruleBody(selector: string): string {
  const marker = `${selector} {`;
  const start = css.indexOf(marker);
  assert.ok(start >= 0, `règle introuvable : ${selector}`);
  const end = css.indexOf("}", start + marker.length);
  assert.ok(end >= 0, `règle incomplète : ${selector}`);
  return css.slice(start + marker.length, end);
}

const light = tokenBlock(":root");
const dark = { ...light, ...tokenBlock('html[data-theme="dark"]') };

function resolve(tokens: Record<string, string>, name: string, depth = 0): string {
  assert.ok(depth < 12, `cycle de variables autour de ${name}`);
  const value = tokens[name];
  assert.ok(value !== undefined, `token manquant : ${name}`);
  const reference = /^var\((--[a-z0-9-]+)\)$/i.exec(value);
  return reference ? resolve(tokens, reference[1], depth + 1) : value;
}

function luminance(hex: string): number {
  const match = /^#([0-9a-f]{6})$/i.exec(hex.trim());
  assert.ok(match, `couleur hexadécimale attendue, reçu : ${hex}`);
  const value = Number.parseInt(match[1], 16);
  const channel = (raw: number) => {
    const c = raw / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return (
    0.2126 * channel((value >> 16) & 255) +
    0.7152 * channel((value >> 8) & 255) +
    0.0722 * channel(value & 255)
  );
}

function contrast(foreground: string, background: string): number {
  const a = luminance(foreground);
  const b = luminance(background);
  const [high, low] = a > b ? [a, b] : [b, a];
  return (high + 0.05) / (low + 0.05);
}

const requiredTokens = [
  "--canvas",
  "--surface-primary",
  "--surface-secondary",
  "--surface-elevated",
  "--surface-inverse",
  "--text-primary",
  "--text-secondary",
  "--text-muted",
  "--text-on-inverse",
  "--accent-primary",
  "--accent-soft",
  "--sun-soft",
  "--forest-strong-text",
  "--border-subtle",
  "--border-strong",
  "--success",
  "--warning",
  "--danger",
  "--info",
];

const contrastPairs = [
  { label: "titre sur fond", fg: "--text-primary", bg: "--canvas", min: 7 },
  { label: "titre sur carte", fg: "--text-primary", bg: "--surface-primary", min: 7 },
  { label: "titre sur surface secondaire", fg: "--text-primary", bg: "--surface-secondary", min: 7 },
  { label: "titre sur surface flottante", fg: "--text-primary", bg: "--surface-elevated", min: 7 },
  { label: "description sur carte", fg: "--text-secondary", bg: "--surface-primary", min: 4.5 },
  { label: "description sur fond", fg: "--text-secondary", bg: "--canvas", min: 4.5 },
  { label: "texte discret sur carte", fg: "--text-muted", bg: "--surface-primary", min: 4.5 },
  { label: "texte discret sur fond", fg: "--text-muted", bg: "--canvas", min: 4.5 },
  { label: "accent sur carte", fg: "--accent-primary", bg: "--surface-primary", min: 4.5 },
  { label: "accent sur fond", fg: "--accent-primary", bg: "--canvas", min: 4.5 },
  { label: "badge éditorial sur fond champagne", fg: "--forest-strong-text", bg: "--sun-soft", min: 4.5 },
  { label: "texte sur surface inversée", fg: "--text-on-inverse", bg: "--surface-inverse", min: 7 },
  { label: "titre sur accent doux", fg: "--text-primary", bg: "--accent-soft", min: 7 },
  { label: "danger sur fond danger", fg: "--danger", bg: "--danger-soft", min: 4.5 },
  { label: "alerte sur fond alerte", fg: "--warning", bg: "--warning-soft", min: 4.5 },
  { label: "succès sur fond succès", fg: "--success", bg: "--success-soft", min: 4.5 },
  { label: "info sur fond info", fg: "--info", bg: "--info-soft", min: 4.5 },
];

describe("design system", () => {
  it("uses theme-aware surfaces in shared operational components", () => {
    for (const selector of [".app-shell-header", ".workspace-hero__veil"]) {
      assert.match(ruleBody(selector), /var\(--canvas\)/);
    }
    for (const selector of [".ledger-panel", ".mode-atelier .ledger-panel"]) {
      const body = ruleBody(selector);
      assert.match(body, /var\(--surface-elevated\)/);
      assert.match(body, /var\(--surface-secondary\)/);
    }
  });

  it("uses semantic surfaces and readable accents in menu panels", () => {
    for (const selector of [".menu-vitrine-card", ".menu-detail__panel", ".register-entry"]) {
      assert.match(ruleBody(selector), /background:\s*var\(--surface-elevated\)/);
    }

    assert.match(ruleBody(".menu-vitrine-carousel"), /var\(--surface-secondary\)/);
    assert.match(ruleBody(".menu-vitrine-carousel__arrow"), /background:\s*var\(--surface-elevated\)/);
    assert.match(ruleBody(".menu-vitrine-card__featured"), /background:\s*var\(--sun-soft\)/);
  });

  it("resolves tenant brand aliases against each active theme", () => {
    assert.match(ruleBody(".tenant-theme"), /--brand:\s*var\(--brand-accent/);
    assert.match(ruleBody('html[data-theme="dark"] .tenant-theme'), /--brand:\s*color-mix/);
    assert.match(ruleBody('html[data-theme="dark"] .tenant-theme'), /--brand-tint:\s*color-mix/);
  });

  it("supports a reduced-motion-aware theme reveal and a CSS fallback", () => {
    assert.match(css, /::view-transition-new\(root\)/);
    assert.match(css, /clip-path:\s*circle/);
    assert.match(css, /html\.theme-transition \*/);
    assert.match(css, /prefers-reduced-motion:\s*no-preference/);
  });

  it("builds the marketing hero from theme tokens at desktop and mobile sizes", () => {
    assert.match(ruleBody(".public-shell"), /--brand-accent:\s*var\(--brand\)/);
    assert.match(ruleBody(".marketing-hero__primary"), /var\(--surface-inverse\)/);
    assert.match(ruleBody(".marketing-hero__primary"), /var\(--text-on-inverse\)/);
    assert.match(ruleBody(".marketing-hero__preview"), /var\(--surface-elevated\)/);
    assert.match(css, /@media \(max-width: 520px\)[\s\S]*\.marketing-hero__photo/);
  });

  it("keeps the product proof compact and proportional across breakpoints", () => {
    assert.match(ruleBody(".product-proof__stage"), /grid-template-columns:\s*minmax\(0,\s*44rem\)\s*11rem/);
    assert.match(ruleBody(".product-proof__browser"), /max-width:\s*44rem/);
    assert.match(ruleBody(".product-proof__phone"), /min-height:\s*22\.5rem/);
    assert.match(ruleBody(".product-proof__phone"), /margin-left:\s*-2\.5rem/);
    assert.match(css, /@media \(max-width: 720px\)[\s\S]*padding:\s*1\.25rem 1rem/);
    assert.doesNotMatch(css, /\.product-proof__menu\b/);
    assert.doesNotMatch(css, /\.product-proof__eyebrow\b/);
  });

  it("expose tous les tokens sémantiques dans les deux thèmes", () => {
    for (const name of requiredTokens) {
      assert.ok(light[name] !== undefined, `token clair manquant : ${name}`);
      assert.ok(dark[name] !== undefined, `token sombre manquant : ${name}`);
    }
  });

  it("sépare les surfaces, par la couleur ou par la bordure", () => {
    // La table du cahier donne canvas et cartes blancs en thème clair :
    // §18.2 exige alors une délimitation perceptible (bordure ou ombre).
    for (const [theme, tokens] of [["clair", light], ["sombre", dark]] as const) {
      const canvas = resolve(tokens, "--canvas");
      const border = resolve(tokens, "--border-subtle");
      for (const surface of ["--surface-primary", "--surface-secondary", "--surface-elevated"]) {
        const value = resolve(tokens, surface);
        assert.ok(
          value !== canvas || border !== canvas,
          `${theme} : ${surface} se confond avec le fond sans bordure distincte`,
        );
      }
    }
  });

  it("respecte les contrastes minimaux de texte dans les deux thèmes", () => {
    for (const [theme, tokens] of [["clair", light], ["sombre", dark]] as const) {
      for (const pair of contrastPairs) {
        const ratio = contrast(resolve(tokens, pair.fg), resolve(tokens, pair.bg));
        assert.ok(
          ratio >= pair.min,
          `${theme} · ${pair.label} : ${pair.fg} sur ${pair.bg} = ${ratio.toFixed(2)} < ${pair.min}`,
        );
      }
    }
  });
});
