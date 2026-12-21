import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";
import manifest from "../app/manifest";
import {
  capabilityStateLabels,
  flattenCapabilities,
  publicCapabilityGroups,
  publicCopyIssues,
  publicEntryLinks,
  publicLimits,
  publicNavigation,
  publicPageCopy,
  publicPrinciples,
  publicRoutes,
  publicSteps,
} from "../features/marketing/services/public-content";

const webRoot = fileURLToPath(new URL("..", import.meta.url));
const appDir = join(webRoot, "app");

type RouteTree = {
  staticRoutes: Set<string>;
  dynamicRoutes: string[];
};

function collectRoutes(dir: string, segments: string[], tree: RouteTree): void {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      if (entry.startsWith("(") || entry.startsWith("_")) {
        collectRoutes(full, segments, tree);
      } else if (entry.startsWith("[")) {
        collectRoutes(full, [...segments, "*"], tree);
      } else {
        collectRoutes(full, [...segments, entry], tree);
      }
      continue;
    }
    if (!/^page\.(tsx|ts|jsx|js)$/.test(entry)) {
      continue;
    }
    const route = `/${segments.join("/")}`.replace(/\/$/, "") || "/";
    if (segments.includes("*")) {
      tree.dynamicRoutes.push(route);
    } else {
      tree.staticRoutes.add(route);
    }
  }
}

const tree: RouteTree = { staticRoutes: new Set<string>(), dynamicRoutes: [] };
collectRoutes(appDir, [], tree);

function normalizeRoute(href: string): string {
  const path = href.split(/[?#]/)[0] ?? href;
  return path.replace(/\/$/, "") || "/";
}

function routeExists(href: string): boolean {
  const route = normalizeRoute(href);
  if (tree.staticRoutes.has(route)) {
    return true;
  }
  const parts = route.split("/").filter(Boolean);
  return tree.dynamicRoutes.some((candidate) => {
    const candidateParts = candidate.split("/").filter(Boolean);
    return (
      candidateParts.length === parts.length &&
      candidateParts.every((part, index) => part === "*" || part === parts[index])
    );
  });
}

describe("site public — contenu", () => {
  it("décrit les principes, le parcours et les limites", () => {
    assert.ok(publicPrinciples.length >= 4);
    assert.ok(publicSteps.length >= 3);
    assert.ok(publicLimits.length >= 4);
    assert.ok(publicCapabilityGroups.length >= 5);
    for (const principle of publicPrinciples) {
      assert.ok(principle.title.trim());
      assert.ok(principle.detail.trim());
    }
    for (const step of publicSteps) {
      assert.ok(step.title.trim());
      assert.ok(step.detail.trim());
    }
    for (const limit of publicLimits) {
      assert.ok(limit.title.trim());
      assert.ok(limit.detail.trim());
    }
  });

  it("n'emploie ni promesse trompeuse ni jargon interne", () => {
    assert.deepEqual(publicCopyIssues(publicPageCopy()), []);
  });

  it("déclare un état connu et unique pour chaque fonction", () => {
    const states = Object.keys(capabilityStateLabels);
    const ids = new Set<string>();
    for (const capability of flattenCapabilities()) {
      assert.ok(states.includes(capability.state), capability.id);
      assert.ok(capability.title.trim(), capability.id);
      assert.ok(capability.summary.trim(), capability.id);
      assert.ok(capability.detail.trim(), capability.id);
      assert.equal(ids.has(capability.id), false, `identifiant dupliqué : ${capability.id}`);
      ids.add(capability.id);
    }
  });

  it("ne renvoie vers aucun écran différé et documente les autres", () => {
    for (const capability of flattenCapabilities()) {
      if (capability.state === "differe") {
        assert.equal(capability.href, undefined, capability.id);
      } else {
        assert.ok(capability.href, `${capability.id} doit pointer vers un écran`);
      }
    }
  });

  it("pointe uniquement vers des écrans réellement livrés", () => {
    for (const href of publicRoutes()) {
      assert.ok(routeExists(href), `route manquante pour ${href}`);
    }
  });

  it("renvoie vers la connexion, l'onboarding et les fonctionnalités", () => {
    assert.equal(publicEntryLinks.preview, "/connexion");
    assert.equal(publicEntryLinks.onboarding, "/onboarding");
    assert.equal(publicEntryLinks.capabilities, "/fonctionnalites");
    const navigationHrefs = publicNavigation.map((link) => link.href);
    assert.ok(navigationHrefs.includes("/"));
    assert.ok(!navigationHrefs.includes("/fonctionnalites"));
    assert.ok(navigationHrefs.includes("/#identite"));
    assert.ok(navigationHrefs.includes("/onboarding"));
    assert.deepEqual(publicNavigation.map((link) => link.label), [
      "Accueil",
      "Votre identité",
      "Mise en route",
    ]);
    const proof = readFileSync(
      new URL("../features/marketing/components/public-product-proof.tsx", import.meta.url),
      "utf8",
    );
    assert.match(proof, /id="identite"/);
  });

  it("rend le changement de thème visible depuis le header public", () => {
    const header = readFileSync(
      new URL("../features/marketing/components/public-header.tsx", import.meta.url),
      "utf8",
    );
    assert.match(header, /useThemePreference/);
    assert.match(header, /saveThemePreference/);
    assert.match(header, /public-header__theme/);
    assert.match(header, /aria-label=\{isDark/);
  });

  it("garde les trois états lisibles en toutes lettres", () => {
    assert.equal(capabilityStateLabels.apercu, "À découvrir");
    assert.equal(capabilityStateLabels["a-valider"], "À confirmer");
    assert.equal(capabilityStateLabels.differe, "Prévu");
  });

  it("ouvre l'application installée sur la connexion, pas sur la présentation publique", () => {
    assert.equal(manifest().start_url, "/connexion");
  });
});
