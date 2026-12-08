import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { NavSection } from "../shared/lib/navigation";
import {
  flattenNavigationResults,
  normalizeNavigationQuery,
  searchNavigation,
} from "../shared/lib/navigation-search";

const icon = () => null;

const sections: NavSection[] = [
  {
    id: "pilotage",
    label: "Pilotage",
    items: [
      {
        label: "Vue d'ensemble",
        href: "/tableau-de-bord",
        icon,
        description: "Chiffres du service et actions du jour.",
        keywords: ["dashboard"],
      },
      {
        label: "Commandes",
        href: "/commandes",
        icon,
        description: "Prendre, suivre et servir une commande.",
        keywords: ["cuisine"],
      },
    ],
  },
  {
    id: "salle",
    label: "Salle & carte",
    items: [
      {
        label: "Réservations",
        href: "/reservations",
        icon,
        description: "Demandes, tables et plan de salle.",
        keywords: ["table", "salle"],
      },
    ],
  },
  {
    id: "gestion",
    label: "Gestion",
    items: [
      {
        label: "Finances",
        href: "/finances",
        icon,
        description: "Caisse, dépenses et paiements.",
        keywords: ["encaissement"],
      },
    ],
  },
];

const labels = (query: string, recent: string[] = []) =>
  searchNavigation(sections, query, recent).map((group) => ({
    id: group.id,
    items: group.items.map((item) => item.label),
  }));

describe("searchNavigation", () => {
  it("sans requête, retourne toutes les sections dans l'ordre", () => {
    assert.deepEqual(labels(""), [
      { id: "pilotage", items: ["Vue d'ensemble", "Commandes"] },
      { id: "salle", items: ["Réservations"] },
      { id: "gestion", items: ["Finances"] },
    ]);
  });

  it("ignore la casse et les accents", () => {
    assert.deepEqual(labels("RESERVATION"), [{ id: "salle", items: ["Réservations"] }]);
    assert.deepEqual(labels("réserv"), [{ id: "salle", items: ["Réservations"] }]);
    assert.equal(normalizeNavigationQuery("  Équipe "), "equipe");
  });

  it("cherche aussi dans les mots-clés, la description et le chemin", () => {
    assert.deepEqual(labels("encaissement"), [{ id: "gestion", items: ["Finances"] }]);
    assert.deepEqual(labels("tableau"), [{ id: "pilotage", items: ["Vue d'ensemble"] }]);
    assert.deepEqual(labels("caisse"), [{ id: "gestion", items: ["Finances"] }]);
  });

  it("exige chaque mot de la requête", () => {
    assert.deepEqual(labels("caisse paiement"), [{ id: "gestion", items: ["Finances"] }]);
    assert.deepEqual(labels("caisse cuisine"), []);
  });

  it("retourne une liste vide sans correspondance", () => {
    assert.deepEqual(labels("zzz"), []);
    assert.deepEqual(flattenNavigationResults(searchNavigation(sections, "zzz")), []);
  });

  it("place les écrans récents en tête sans doublon", () => {
    assert.deepEqual(labels("", ["/finances"]), [
      { id: "recent", items: ["Finances"] },
      { id: "pilotage", items: ["Vue d'ensemble", "Commandes"] },
      { id: "salle", items: ["Réservations"] },
    ]);
  });

  it("ignore les récents inconnus et les doublons", () => {
    assert.deepEqual(labels("", ["/inconnu", "/finances", "/finances"]), [
      { id: "recent", items: ["Finances"] },
      { id: "pilotage", items: ["Vue d'ensemble", "Commandes"] },
      { id: "salle", items: ["Réservations"] },
    ]);
  });

  it("n'affiche pas les récents quand une requête est saisie", () => {
    assert.deepEqual(labels("caisse", ["/commandes"]), [{ id: "gestion", items: ["Finances"] }]);
  });

  it("aplatit les groupes dans l'ordre d'affichage", () => {
    const flat = flattenNavigationResults(searchNavigation(sections, "", ["/finances"]));
    assert.deepEqual(
      flat.map((item) => item.href),
      ["/finances", "/tableau-de-bord", "/commandes", "/reservations"],
    );
  });
});
