import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  can,
  createStaffMember,
  deactivateStaffMember,
  reactivateStaffMember,
  searchStaffMembers,
  validateStaffDraft,
} from "../features/staff/services/staff-rules";
import type { StaffDraftInput, StaffMember } from "../features/staff/types/staff.types";

function draft(overrides: Partial<StaffDraftInput> = {}): StaffDraftInput {
  return {
    name: "Aminatou Sègbédji",
    phone: "+229 97 12 34 56",
    email: "aminatou@exemple.bj",
    role: "GESTIONNAIRE",
    establishmentLine: "Cotonou, Porto-Novo",
    note: "Gestion du service du soir",
    ...overrides,
  };
}

function member(overrides: Partial<StaffMember> = {}): StaffMember {
  return {
    id: "STAFF-1",
    name: "Aminatou Sègbédji",
    phone: "97 12 34 56",
    email: "aminatou@exemple.bj",
    role: "GESTIONNAIRE",
    status: "ACTIF",
    establishmentIds: ["Cotonou"],
    note: "",
    createdAt: "2026-11-20T08:00:00.000Z",
    deactivatedAt: null,
    deactivationReason: null,
    history: [],
    origin: "local",
    ...overrides,
  };
}

describe("équipe et permissions", () => {
  it("limite les actions sensibles aux rôles autorisés", () => {
    assert.equal(can("PROPRIETAIRE", "team.roles.write"), true);
    assert.equal(can("GESTIONNAIRE", "payments.refund"), true);
    assert.equal(can("CAISSIER", "catalog.price.write"), false);
    assert.equal(can("LIVREUR", "team.read"), false);
  });

  it("refuse un numéro déjà associé à un autre membre", () => {
    const errors = validateStaffDraft(draft(), [member()]);
    assert.match(errors.phone ?? "", /déjà associé/);
  });

  it("garde un seul propriétaire", () => {
    const owner = member({ id: "STAFF-OWNER", role: "PROPRIETAIRE" });
    assert.match(
      validateStaffDraft(draft({ role: "PROPRIETAIRE" }), [owner]).role ?? "",
      /Un seul propriétaire/,
    );
    assert.match(
      validateStaffDraft(draft({ role: "CAISSIER" }), [owner], owner.id).role ?? "",
      /Un propriétaire doit rester/,
    );
  });

  it("crée une fiche locale avec un historique de création", () => {
    const created = createStaffMember({
      input: draft(),
      id: "STAFF-LOCAL",
      createdAt: "2026-11-30T09:00:00.000Z",
    });
    assert.equal(created.status, "ACTIF");
    assert.equal(created.origin, "local");
    assert.deepEqual(created.establishmentIds, ["Cotonou", "Porto-Novo"]);
    assert.equal(created.history[0]?.type, "CREATION");
  });

  it("désactive sans supprimer puis réactive sans effacer le motif", () => {
    const disabled = deactivateStaffMember(member(), {
      reason: "Fin de collaboration",
      actor: "Propriétaire",
      at: "2026-11-30T18:00:00.000Z",
    });
    assert.equal(disabled.status, "DESACTIVE");
    assert.equal(disabled.deactivationReason, "Fin de collaboration");
    assert.equal(disabled.history[0]?.type, "DESACTIVATION");

    const reactivated = reactivateStaffMember(disabled, {
      actor: "Propriétaire",
      at: "2026-12-01T08:00:00.000Z",
    });
    assert.equal(reactivated.status, "ACTIF");
    assert.equal(reactivated.deactivationReason, "Fin de collaboration");
    assert.equal(reactivated.history[0]?.type, "REACTIVATION");
    assert.equal(reactivated.history.length, 2);
  });

  it("refuse de désactiver le propriétaire", () => {
    assert.throws(
      () =>
        deactivateStaffMember(member({ role: "PROPRIETAIRE" }), {
          reason: "Changement de poste",
          actor: "Propriétaire",
          at: "2026-11-30T18:00:00.000Z",
        }),
      /ne peut pas être désactivé/,
    );
  });

  it("cherche sans tenir compte des accents", () => {
    const [found] = searchStaffMembers([member()], "segbedji");
    assert.equal(found?.id, "STAFF-1");
  });
});
