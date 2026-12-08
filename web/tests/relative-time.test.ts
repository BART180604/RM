import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatRelativeTime } from "../shared/utils/relative-time";

const now = new Date("2026-12-08T12:00:00.000Z");
const ago = (seconds: number) => new Date(now.getTime() - seconds * 1000).toISOString();

describe("formatRelativeTime", () => {
  it("affiche l'instant pour le présent ou une date future", () => {
    assert.equal(formatRelativeTime(ago(0), now), "À l'instant");
    assert.equal(formatRelativeTime(ago(59), now), "À l'instant");
    assert.equal(formatRelativeTime(ago(-120), now), "À l'instant");
  });

  it("compte en minutes puis en heures", () => {
    assert.equal(formatRelativeTime(ago(60), now), "Il y a 1 min");
    assert.equal(formatRelativeTime(ago(59 * 60), now), "Il y a 59 min");
    assert.equal(formatRelativeTime(ago(60 * 60), now), "Il y a 1 h");
    assert.equal(formatRelativeTime(ago(23 * 3600), now), "Il y a 23 h");
  });

  it("compte en jours jusqu'à une semaine", () => {
    assert.equal(formatRelativeTime(ago(24 * 3600), now), "Il y a 1 j");
    assert.equal(formatRelativeTime(ago(6 * 24 * 3600), now), "Il y a 6 j");
  });

  it("affiche une date au-delà d'une semaine", () => {
    assert.equal(formatRelativeTime("2026-11-30T10:00:00.000Z", now), "30 nov.");
  });

  it("refuse une valeur invalide sans inventer de date", () => {
    assert.equal(formatRelativeTime("pas-une-date", now), "Date indisponible");
  });
});
