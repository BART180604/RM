import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { canManageTenant } from "../features/tenants/services/management-session";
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
    assert.equal(rive?.tenantId, "tenant-rive-dore");
    assert.equal(rive?.mainEstablishmentId, "etab-rive-dore");
    const jardin = await resolveTenantBySlug("jardin-dor");
    assert.equal(jardin?.tenantId, "tenant-jardin-dor");
    assert.equal(jardin?.name, "Le Jardin d'Or");
    assert.equal(await resolveTenantBySlug("inconnu"), null);
    assert.equal(await resolveTenantBySlug("admin"), null);
  });

  it("isole les tenants dans l'adaptateur de développement", async () => {
    const repository = createDevTenantRepository(devTenants);
    assert.equal((await repository.findBySlug("rive-dore"))?.tenantId, "tenant-rive-dore");
    assert.equal(
      (await repository.findBySlug("maquis-du-port"))?.tenantId,
      "tenant-maquis-port",
    );
    assert.equal((await repository.findById("tenant-rive-dore"))?.slug, "rive-dore");
    assert.equal(await repository.findBySlug("autre"), null);
  });

  it("n'accorde l'aperçu privé qu'à une session portant le tenant", () => {
    assert.equal(canManageTenant(null, "tenant-rive-dore"), false);
    assert.equal(canManageTenant({ userId: "u", tenantIds: [] }, "tenant-rive-dore"), false);
    assert.equal(
      canManageTenant({ userId: "u", tenantIds: ["tenant-maquis-port"] }, "tenant-rive-dore"),
      false,
    );
    assert.equal(
      canManageTenant({ userId: "u", tenantIds: ["tenant-rive-dore"] }, "tenant-rive-dore"),
      true,
    );
  });
});
