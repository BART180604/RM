import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  customerInitials,
  createCustomer,
  formatPhone,
  normalizeSearch,
  searchCustomers,
  splitPreferences,
  validateCustomerDraft,
} from "../features/customers/services/customer-rules";
import type { Customer, CustomerDraftInput } from "../features/customers/types/customers.types";

function draft(overrides: Partial<CustomerDraftInput> = {}): CustomerDraftInput {
  return {
    name: "Awa Sossou",
    phone: "+229 97 12 34 56",
    email: "awa@exemple.bj",
    city: "Cotonou",
    addressLine: "Rue des pêcheurs",
    landmark: "Près du marché",
    notes: "Livraison le soir",
    preferences: "épicé, sans oignon, épicé",
    ...overrides,
  };
}

function existingCustomer(): Customer {
  return {
    id: "CLI-1",
    name: "Kossi",
    phone: "97 12 34 56",
    email: "",
    city: "Porto-Novo",
    addresses: [],
    notes: "",
    preferences: [],
    orderCount: 1,
    lastOrderAt: "2026-11-28T12:00:00.000Z",
    totalSpentCents: 2500,
    currency: "XOF",
    createdAt: "2026-11-20T08:00:00.000Z",
    origin: "local",
  };
}

describe("répertoire clients", () => {
  it("normalise la recherche sans accent et sans casse", () => {
    assert.equal(normalizeSearch("Épicé"), "epice");
  });

  it("refuse un numéro déjà utilisé par un autre client", () => {
    const errors = validateCustomerDraft(draft(), [existingCustomer()]);
    assert.match(errors.phone ?? "", /déjà associé/);
  });

  it("crée un client local avec des préférences uniques et entières", () => {
    const customer = createCustomer(draft(), {
      id: "CLI-LOCAL-1",
      createdAt: "2026-11-30T09:00:00.000Z",
    });
    assert.equal(customer.name, "Awa Sossou");
    assert.equal(customer.city, "Cotonou");
    assert.equal(customer.addresses.length, 1);
    assert.equal(customer.preferences.length, 2);
    assert.equal(customer.totalSpentCents, 0);
    assert.equal(customer.currency, "XOF");
    assert.equal(customer.origin, "local");
  });

  it("retrouve un client par ville accentuée", () => {
    const customer = createCustomer(draft(), {
      id: "CLI-LOCAL-2",
      createdAt: "2026-11-30T09:00:00.000Z",
    });
    assert.deepEqual(
      searchCustomers([customer], "cotonou").map((item) => item.id),
      ["CLI-LOCAL-2"],
    );
  });

  it("formate le téléphone et limite les initiales aux mots utiles", () => {
    assert.equal(formatPhone("97123456"), "97 12 34 56");
    assert.equal(customerInitials("Awa S. — exemple"), "AS");
    assert.deepEqual(splitPreferences("un, deux,, trois,quatre,cinq,six"), [
      "un",
      "deux",
      "trois",
      "quatre",
      "cinq",
    ]);
  });
});
