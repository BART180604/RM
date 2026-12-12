import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { canManageTenant } from "../features/identity/services/session-rules";
import {
  createDevTenantRepository,
  devTenants,
} from "../features/tenants/services/tenant-repository.dev";
import { normalizeTenantSlug } from "../features/tenants/services/tenant-slug";
import { resolveTenantBySlug } from "../features/tenants/services/tenants.service";

describe("résolution du restaurant", () => {
  it("normalise accents, casse et séparateurs", () => {
    assert.equal(normalizeTenantSlug("  Le Rive d'Or "), "le-rive-d-or");
    assert.equal(normalizeTenantSlug("MAQUIS   du Port"), "maquis-du-port");
    assert.equal(normalizeTenantSlug("Étoile"), "etoile");
  });

  it("refuse un slug trop court ou réservé", () => {
    assert.equal(normalizeTenantSlug("ab"), null);
    assert.equal(normalizeTenantSlug("admin"), null);
    assert.equal(normalizeTenantSlug("menu"), null);
    assert.equal(normalizeTenantSlug("!!!"), null);
  });

  it("résout un slug connu et refuse un inconnu", async () => {
    const rive = await resolveTenantBySlug("rive-dore");
    assert.equal(rive?.tenantId, "11111111-1111-4111-8111-111111111111");
    assert.equal(rive?.mainEstablishmentId, "55555555-5555-4555-8555-555555555555");
    const jardin = await resolveTenantBySlug("jardin-dor");
    assert.equal(jardin?.tenantId, "33333333-3333-4333-8333-333333333333");
    assert.equal(jardin?.name, "Le Jardin d'Or");
    assert.equal(await resolveTenantBySlug("inconnu"), null);
    assert.equal(await resolveTenantBySlug("admin"), null);
  });

  it("isole les tenants dans l'adaptateur de développement", async () => {
    const repository = createDevTenantRepository(devTenants);
    assert.equal((await repository.findBySlug("rive-dore"))?.tenantId, "11111111-1111-4111-8111-111111111111");
    assert.equal(
      (await repository.findBySlug("maquis-du-port"))?.tenantId,
      "22222222-2222-4222-8222-222222222222",
    );
    assert.equal((await repository.findById("11111111-1111-4111-8111-111111111111"))?.slug, "rive-dore");
    assert.equal(await repository.findBySlug("autre"), null);
  });

  it("n'accorde l'aperçu privé qu'à la session du tenant concerné", () => {
    assert.equal(canManageTenant(null, "11111111-1111-4111-8111-111111111111"), false);
    assert.equal(canManageTenant({ tenantId: "22222222-2222-4222-8222-222222222222" }, "11111111-1111-4111-8111-111111111111"), false);
    assert.equal(canManageTenant({ tenantId: "11111111-1111-4111-8111-111111111111" }, "11111111-1111-4111-8111-111111111111"), true);
  });
});
