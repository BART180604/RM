import type { ComponentType } from "react";
import {
  CalendarCheckIcon,
  CustomersIcon,
  DashboardIcon,
  DeliveryIcon,
  FinanceIcon,
  MenuBookIcon,
  OrdersIcon,
  ProductionIcon,
  ReportIcon,
  SettingsIcon,
  StockIcon,
  TeamIcon,
} from "../components/icons";

export type NavItem = {
  label: string;
  href: string;
  icon: ComponentType<{ className?: string }>;
  description: string;
  keywords?: readonly string[];
  available?: boolean;
};

export type NavSection = {
  id: string;
  label: string;
  items: NavItem[];
};

/**
 * Registre unique des écrans : sidebar, navigation mobile et palette de
 * commandes lisent la même source. Ajouter un écran ici le rend découvrable
 * partout, sans dupliquer de liste.
 */
export const navigationSections: NavSection[] = [
  {
    id: "pilotage",
    label: "Pilotage",
    items: [
      {
        label: "Vue d'ensemble",
        href: "/tableau-de-bord",
        icon: DashboardIcon,
        description: "Chiffres du service et actions du jour.",
        keywords: ["tableau", "bord", "accueil", "dashboard"],
      },
      {
        label: "Commandes",
        href: "/commandes",
        icon: OrdersIcon,
        description: "Prendre, suivre et servir une commande.",
        keywords: ["commande", "ticket", "service", "cuisine"],
      },
      {
        label: "Production",
        href: "/production",
        icon: ProductionIcon,
        description: "Plans, lots préparés et pertes déclarées.",
        keywords: ["plan", "lot", "préparation", "perte"],
      },
      {
        label: "Livraisons",
        href: "/livraisons",
        icon: DeliveryIcon,
        description: "Tournées, coursiers et remises.",
        keywords: ["livreur", "coursier", "tournée", "adresse"],
      },
    ],
  },
  {
    id: "salle",
    label: "Salle & carte",
    items: [
      {
        label: "Menu",
        href: "/menu",
        icon: MenuBookIcon,
        description: "Plats, catégories, prix et disponibilité.",
        keywords: ["carte", "plat", "catégorie", "prix", "photo"],
      },
      {
        label: "Réservations",
        href: "/reservations",
        icon: CalendarCheckIcon,
        description: "Demandes, tables et plan de salle.",
        keywords: ["table", "salle", "créneau", "client", "plan"],
      },
      {
        label: "Clients",
        href: "/clients",
        icon: CustomersIcon,
        description: "Fiches clients, préférences et historique.",
        keywords: ["client", "fidélité", "téléphone", "carnet"],
      },
    ],
  },
  {
    id: "gestion",
    label: "Gestion",
    items: [
      {
        label: "Stocks",
        href: "/stocks",
        icon: StockIcon,
        description: "Ingrédients, mouvements et inventaire.",
        keywords: ["stock", "ingrédient", "inventaire", "recette"],
      },
      {
        label: "Finances",
        href: "/finances",
        icon: FinanceIcon,
        description: "Caisse, dépenses et paiements.",
        keywords: ["caisse", "encaissement", "dépense", "paiement", "remboursement"],
      },
      {
        label: "Rapports",
        href: "/rapports",
        icon: ReportIcon,
        description: "Journal du service et exports.",
        keywords: ["rapport", "journal", "export", "analyse"],
      },
      {
        label: "Équipe",
        href: "/equipe",
        icon: TeamIcon,
        description: "Membres, rôles et permissions.",
        keywords: ["équipe", "membre", "rôle", "permission", "personnel"],
      },
    ],
  },
  {
    id: "reglages",
    label: "Réglages",
    items: [
      {
        label: "Paramètres",
        href: "/parametres",
        icon: SettingsIcon,
        description: "Établissement, apparence et données locales.",
        keywords: ["paramètre", "réglage", "établissement", "thème", "données"],
      },
    ],
  },
];

export const navItems: NavItem[] = navigationSections.flatMap((section) => section.items);

export function findNavigationItem(href: string): NavItem | undefined {
  return navItems.find((item) => item.href === href);
}
