import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { safeRedirectPath } from "../features/identity/services/redirect-rules";

describe("retour après connexion", () => {
  it("accepte un chemin interne", () => {
    assert.equal(safeRedirectPath("/menu"), "/menu");
    assert.equal(safeRedirectPath("/r/jardin-dor/apercu"), "/r/jardin-dor/apercu");
    assert.equal(safeRedirectPath("/commandes?etat=ouvert"), "/commandes?etat=ouvert");
  });

  it("refuse une redirection ouverte", () => {
    assert.equal(safeRedirectPath("https://exemple.test"), "/tableau-de-bord");
    assert.equal(safeRedirectPath("//exemple.test"), "/tableau-de-bord");
    assert.equal(safeRedirectPath("/\\exemple.test"), "/tableau-de-bord");
    assert.equal(safeRedirectPath("/menu\nSet-Cookie: x"), "/tableau-de-bord");
  });

  it("retombe sur le tableau de bord sans valeur", () => {
    assert.equal(safeRedirectPath(null), "/tableau-de-bord");
    assert.equal(safeRedirectPath(""), "/tableau-de-bord");
    assert.equal(safeRedirectPath(undefined, "/connexion"), "/connexion");
  });
});
