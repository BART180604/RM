import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { validateSignup, type SignupValues } from "../features/identity/services/signup-rules";

const valid: SignupValues = {
  restaurantName: "Le Jardin d'Or",
  email: "direction@jardin-dor.test",
  password: "Jardin-Dor-2026!",
  confirmation: "Jardin-Dor-2026!",
  consent: true,
};

describe("inscription", () => {
  it("accepte un formulaire complet", () => {
    assert.deepEqual(validateSignup(valid), {});
  });

  it("exige un nom, un e-mail valide et un consentement", () => {
    const errors = validateSignup({
      ...valid,
      restaurantName: " ",
      email: "pas-un-email",
      consent: false,
    });
    assert.ok(errors.restaurantName);
    assert.ok(errors.email);
    assert.ok(errors.consent);
  });

  it("impose 12 caractères et la confirmation", () => {
    const errors = validateSignup({ ...valid, password: "court", confirmation: "court" });
    assert.ok(errors.password);
    const mismatch = validateSignup({ ...valid, confirmation: "autre-mot-de-passe" });
    assert.ok(mismatch.confirmation);
  });
});
