import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  addMoney,
  formatMoney,
  money,
} from "../features/storefront/services/money";

describe("montants entiers", () => {
  it("formate le XOF sans décimale", () => {
    const text = formatMoney(money(2500, "XOF"));
    assert.match(text, /2\s?500/);
    assert.match(text, /F/);
  });

  it("formate l'euro depuis ses centimes", () => {
    const text = formatMoney(money(2500, "EUR"));
    assert.match(text, /25,00/);
    assert.match(text, /€/);
  });

  it("refuse les montants non entiers", () => {
    assert.throws(() => money(25.5, "XOF"));
    assert.throws(() => money(Number.NaN, "XOF"));
    assert.throws(() => money(Number.POSITIVE_INFINITY, "XOF"));
  });

  it("additionne une seule devise à la fois", () => {
    assert.equal(addMoney(money(1000, "XOF"), money(500, "XOF")).minorAmount, 1500);
    assert.throws(() => addMoney(money(1000, "XOF"), money(500, "EUR")));
  });

  it("refuse une devise inconnue", () => {
    assert.throws(() => money(100, "GBP" as never));
  });

  it("accepte un montant négatif de correction", () => {
    assert.equal(formatMoney(money(-500, "XOF")).length > 0, true);
  });
});
