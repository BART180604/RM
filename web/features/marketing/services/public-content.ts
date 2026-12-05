import type {
  CapabilityState,
  PublicCapability,
  PublicCapabilityGroup,
  PublicLink,
  PublicLimit,
  PublicPrinciple,
  PublicStep,
} from "../types/public.types";

export const publicNavigation: PublicLink[] = [
  { href: "/", label: "Présentation" },
  { href: "/fonctionnalites", label: "Fonctionnalités" },
  { href: "/onboarding", label: "Configuration" },
];

export const publicEntryLinks = {
  preview: "/connexion",
  onboarding: "/onboarding",
  capabilities: "/fonctionnalites",
  help: "/parametres/aide",
} as const;

export const publicPrinciples: PublicPrinciple[] = [
  {
    id: "etats",
    index: "01",
    title: "Quatre états, jamais un seul",
    detail:
      "La commande, la préparation, l'exécution et le paiement restent séparés. Une commande servie avant d'être payée ne devient pas une anomalie.",
  },
  {
    id: "montants",
    index: "02",
    title: "Des montants entiers en XOF",
    detail:
      "Les prix sont écrits en francs CFA, sans décimale inventée : 1 500 F, jamais 1 500,00. Aucun total approximatif n'est présenté comme une caisse.",
  },
  {
    id: "decision",
    index: "03",
    title: "La décision reste humaine",
    detail:
      "Les suggestions de production et de stock restent modifiables. Un invendu n'est ni revendu ni jeté automatiquement : l'exploitant choisit.",
  },
  {
    id: "telephone",
    index: "04",
    title: "Le téléphone d'abord",
    detail:
      "Les écrans sont pensés pour un service debout, en pleine lumière. L'ordinateur reste une variante confortable, pas une condition d'usage.",
  },
];

export const publicSteps: PublicStep[] = [
  {
    id: "configurer",
    index: "01",
    title: "Décrire le restaurant",
    detail:
      "Une configuration guidée en sept étapes : activité, établissement, premiers plats, paiements réellement acceptés, puis équipe facultative.",
  },
  {
    id: "servir",
    index: "02",
    title: "Tenir le service",
    detail:
      "Commandes, production, livraisons et caisse avancent ensemble sans mélanger les états. Chaque geste sensible laisse une trace.",
  },
  {
    id: "lire",
    index: "03",
    title: "Lire la journée",
    detail:
      "Le journal du service sépare les commandes confirmées, les encaissements confirmés, les paiements en attente et les pertes.",
  },
];

export const publicLimits: PublicLimit[] = [
  {
    id: "paiements",
    title: "Aucun paiement réel n'est encaissé",
    detail:
      "L'aperçu enregistre des intentions et des statuts locaux. Un mobile money en attente n'est jamais affiché comme payé sans confirmation du prestataire.",
  },
  {
    id: "serveur",
    title: "Aucune donnée n'est envoyée à un serveur",
    detail:
      "Les écrans utilisent des données fictives et la mémoire du navigateur. Aucun compte, aucune session serveur et aucune migration ne sont créés.",
  },
  {
    id: "invitations",
    title: "Aucune invitation n'est envoyée",
    detail:
      "La configuration peut préparer une adresse de collaborateur, mais elle ne crée pas de compte et n'envoie aucun message.",
  },
  {
    id: "invendus",
    title: "Aucun invendu n'est revendu automatiquement",
    detail:
      "Le sort d'un restant relève d'une décision de l'exploitant, pour des raisons de sécurité alimentaire et de responsabilité.",
  },
];

export const publicCapabilityGroups: PublicCapabilityGroup[] = [
  {
    id: "service",
    index: "01",
    title: "Service et commandes",
    description:
      "Prendre une commande sans perdre les personnalisations, et garder chaque état lisible jusqu'au paiement.",
    capabilities: [
      {
        id: "commandes-quatre-etats",
        title: "Commandes à quatre dimensions",
        summary:
          "La commande, la préparation, l'exécution et le paiement restent quatre informations distinctes.",
        detail:
          "Une commande peut être payée avant d'être préparée ou servie avant d'être réglée. Les écrans n'affichent jamais un statut unique qui masquerait les autres.",
        state: "apercu",
        icon: "orders",
        href: "/commandes",
      },
      {
        id: "personnalisations",
        title: "Options et instruction libre",
        summary:
          "Les groupes d'options, suppléments et consignes sont copiés dans la ligne de commande.",
        detail:
          "Le nom, le prix et les options sont figés au moment de la commande. Un changement de carte plus tard ne réécrit pas une commande passée.",
        state: "apercu",
        icon: "menu",
        href: "/commandes/nouvelle",
      },
      {
        id: "menu-disponibilite",
        title: "Menu et disponibilité",
        summary:
          "Les catégories s'ordonnent, se ferment avec un motif et se rouvrent sans rien supprimer.",
        detail:
          "Un plat indisponible sort du sélecteur de commande tout en gardant son historique. Les catégories fermées ne disparaissent pas de la carte.",
        state: "apercu",
        icon: "menu",
        href: "/menu",
      },
    ],
  },
  {
    id: "production",
    index: "02",
    title: "Production et invendus",
    description:
      "Suivre ce qui est prévu, préparé, vendu, restant et perdu, sans transformer une estimation en vérité physique.",
    capabilities: [
      {
        id: "feuille-production",
        title: "Feuille de production quotidienne",
        summary:
          "Prévu, préparé, vendu, restant et perdu se saisissent sur un seul écran.",
        detail:
          "La feuille reprend le vocabulaire du service et accepte une valeur prévue modifiable par l'exploitant. Les chiffres restent lisibles sur téléphone.",
        state: "apercu",
        icon: "production",
        href: "/production",
      },
      {
        id: "decision-restants",
        title: "Décision humaine sur les restants",
        summary:
          "Les suggestions affichent leurs sources et ne déclenchent aucune revente automatique.",
        detail:
          "Une suggestion de production peut être ignorée ou corrigée. Le sort d'un invendu est décidé par l'exploitant, avec un motif et une trace.",
        state: "apercu",
        icon: "production",
        href: "/production",
      },
      {
        id: "bilan-pertes",
        title: "Bilan des invendus et des pertes",
        summary:
          "Le vendu, le restant et le perdu restent trois lectures distinctes.",
        detail:
          "Le bilan ne présente pas la perte comme une vente manquée. Les taux affichés s'appuient sur les quantités saisies, jamais sur une estimation implicite.",
        state: "apercu",
        icon: "report",
        href: "/rapports",
      },
    ],
  },
  {
    id: "caisse",
    index: "03",
    title: "Caisse, paiements et livraisons",
    description:
      "Encaisser plusieurs moyens de paiement, tracer les corrections et organiser les livraisons sans fausse confirmation.",
    capabilities: [
      {
        id: "paiements-separes",
        title: "Paiements séparés de la commande",
        summary:
          "Une commande peut être réglée par plusieurs moyens, chacun avec son propre statut.",
        detail:
          "Espèces, mobile money, carte ou chèque restent des opérations distinctes. Une correction conserve le paiement d'origine et son motif.",
        state: "apercu",
        icon: "finance",
        href: "/finances",
      },
      {
        id: "confirmation-prestataire",
        title: "Confirmation du prestataire",
        summary:
          "Un paiement électronique en attente n'est jamais présenté comme reçu.",
        detail:
          "Le mobile money et la carte rappellent que la confirmation viendra du prestataire. Aucune donnée de carte sensible n'est saisie ni stockée.",
        state: "apercu",
        icon: "key",
        href: "/parametres/paiements",
      },
      {
        id: "cloture-caisse",
        title: "Clôture de caisse avec écart motivé",
        summary:
          "Un comptage différent du solde théorique exige un motif avant la clôture.",
        detail:
          "L'écart de caisse est affiché comme estimatif. La clôture ne remplace pas une comptabilité et ne réécrit aucun paiement.",
        state: "apercu",
        icon: "receipt",
        href: "/finances/cloture",
      },
      {
        id: "livraisons-tournees",
        title: "Livraisons et tournées manuelles",
        summary:
          "Les destinations, créneaux et repères se saisissent sans GPS obligatoire.",
        detail:
          "Plusieurs livraisons peuvent être regroupées dans une tournée décidée par l'exploitant. Aucun prestataire de livraison n'est simulé.",
        state: "apercu",
        icon: "delivery",
        href: "/livraisons",
      },
    ],
  },
  {
    id: "stocks",
    index: "04",
    title: "Clients, stocks et recettes",
    description:
      "Retrouver un client, historiser les mouvements et comparer le stock théorique au comptage réel.",
    capabilities: [
      {
        id: "repertoire-clients",
        title: "Répertoire clients minimal",
        summary:
          "Nom, téléphone et adresses utiles, sans collecter plus que nécessaire.",
        detail:
          "La recherche ignore les accents. Les données restent fictives dans l'aperçu et la durée de conservation reste à décider avec le pilote.",
        state: "apercu",
        icon: "customers",
        href: "/clients",
      },
      {
        id: "mouvements-stock",
        title: "Mouvements de stock historisés",
        summary:
          "Une sortie ou une perte exige un motif et reste dans l'historique.",
        detail:
          "Aucun mouvement n'est effacé. Une correction ajoute une écriture lisible plutôt que de réécrire la précédente.",
        state: "apercu",
        icon: "stock",
        href: "/stocks/mouvements",
      },
      {
        id: "inventaire-physique",
        title: "Inventaire physique estimatif",
        summary:
          "Le comptage est comparé au stock théorique sans être présenté comme une vérité absolue.",
        detail:
          "Un écart non expliqué reste signalé. Le stock théorique dépend des mouvements saisis et peut diverger du stock réel.",
        state: "apercu",
        icon: "stock",
        href: "/stocks/inventaire",
      },
      {
        id: "recettes-cout",
        title: "Recettes et coût matière",
        summary:
          "Une recette affiche un coût entier en XOF et la source de son calcul.",
        detail:
          "Le coût matière aide à décider, mais ne remplace pas le prix de vente ni la marge nette. Les ingrédients et quantités restent modifiables.",
        state: "apercu",
        icon: "stock",
        href: "/stocks/recettes",
      },
    ],
  },
  {
    id: "equipe",
    index: "05",
    title: "Équipe, réservations et rapports",
    description:
      "Donner des accès lisibles, garder les réservations optionnelles et produire un journal de service honnête.",
    capabilities: [
      {
        id: "equipe-roles",
        title: "Équipe et rôles sans suppression",
        summary:
          "Un collaborateur se désactive avec une date et un motif, sans perdre sa fiche.",
        detail:
          "La matrice des droits est lisible sans dépendre de la couleur. Le propriétaire peut rester seul : aucun compte supplémentaire n'est imposé.",
        state: "apercu",
        icon: "team",
        href: "/equipe",
      },
      {
        id: "reservations-optionnelles",
        title: "Réservations et plan de salle optionnels",
        summary:
          "Les réservations ne s'imposent pas à une activité de livraison ou de retrait.",
        detail:
          "Le plan de salle reste facultatif. Les transitions demandent un motif et aucune table ni réservation n'est supprimée de l'historique.",
        state: "a-valider",
        icon: "calendar",
        href: "/reservations",
      },
      {
        id: "journal-service",
        title: "Journal du service",
        summary:
          "Les commandes confirmées, les encaissements confirmés et les pertes restent séparés.",
        detail:
          "Un jour sans écriture est un état normal, pas une panne. Le journal n'est pas présenté comme une clôture comptable.",
        state: "apercu",
        icon: "report",
        href: "/rapports",
      },
      {
        id: "exports",
        title: "Exports CSV dans le navigateur",
        summary:
          "Les exports sont générés localement, sans envoi de fichier vers un serveur.",
        detail:
          "Les colonnes distinguent les ventes, les encaissements et les pertes. Un export vide ou partiel est signalé au lieu d'afficher un total trompeur.",
        state: "apercu",
        icon: "report",
        href: "/rapports/exports",
      },
    ],
  },
  {
    id: "configuration",
    index: "06",
    title: "Configuration, accès et limites",
    description:
      "Préparer le restaurant pas à pas, tout en disant clairement ce qui dépend encore du service réel.",
    capabilities: [
      {
        id: "configuration-guidee",
        title: "Configuration guidée en sept étapes",
        summary:
          "Activité, établissement, premiers plats, paiements, équipe puis récapitulatif.",
        detail:
          "Chaque étape reste modifiable. La configuration enregistre les choix dans le navigateur et les reporte dans les paramètres locaux.",
        state: "apercu",
        icon: "settings",
        href: "/onboarding",
      },
      {
        id: "parametres",
        title: "Paramètres non autoritaires",
        summary:
          "Les écrans de paramètres préparent les choix sans accorder de droit serveur.",
        detail:
          "Le navigateur ne décide jamais des rôles ni des accès. Le contrôle final restera côté serveur, avec l'établissement issu de la session.",
        state: "apercu",
        icon: "settings",
        href: "/parametres",
      },
      {
        id: "connexion-apercu",
        title: "Connexion d'aperçu",
        summary:
          "L'écran de connexion mène à la configuration locale, sans créer de session serveur.",
        detail:
          "Aucun mot de passe n'est vérifié par un serveur dans cet aperçu. L'authentification complète, la récupération et la révocation restent à livrer.",
        state: "apercu",
        icon: "key",
        href: "/connexion",
      },
      {
        id: "invitations",
        title: "Invitation de collaborateur",
        summary:
          "Une adresse peut être préparée localement, sans envoi ni création de compte.",
        detail:
          "L'envoi réel, l'acceptation et l'attribution des rôles demandent le service d'authentification et une validation explicite.",
        state: "differe",
        icon: "team",
      },
      {
        id: "mot-de-passe",
        title: "Mot de passe oublié",
        summary:
          "La demande et la définition d'un nouveau mot de passe restent différées.",
        detail:
          "Ces parcours exigent des jetons à durée limitée, une rotation et une révocation de session. Ils ne sont pas simulés dans l'aperçu.",
        state: "differe",
        icon: "key",
      },
      {
        id: "integrations",
        title: "Intégrations de paiement",
        summary:
          "Les prestataires de mobile money et de carte seront branchés après le pilote.",
        detail:
          "La confirmation passera par un message authentifié et rejouable sans doublon. Aucun paiement ne sera déclaré reçu sur la seule foi du navigateur.",
        state: "differe",
        icon: "finance",
      },
    ],
  },
];

export const capabilityStateLabels: Record<CapabilityState, string> = {
  apercu: "Aperçu local",
  "a-valider": "À valider avec le pilote",
  differe: "Différé après le pilote",
};

export const capabilityStateDetails: Record<CapabilityState, string> = {
  apercu: "Utilisable dans cet aperçu, avec des données fictives.",
  "a-valider": "Présent, mais son utilité réelle reste à confirmer sur le terrain.",
  differe: "Volontairement non simulé avant le service réel.",
};

export function flattenCapabilities(
  groups: PublicCapabilityGroup[] = publicCapabilityGroups,
): PublicCapability[] {
  return groups.flatMap((group) => group.capabilities);
}

export function publicRoutes(): string[] {
  const listed = [
    ...publicNavigation.map((link) => link.href),
    ...Object.values(publicEntryLinks),
    ...flattenCapabilities()
      .map((capability) => capability.href)
      .filter((href): href is string => Boolean(href)),
  ];
  return [...new Set(listed)].sort();
}

const forbiddenClaims = [
  "gratuit",
  "adopté par",
  "déjà adopté",
  "garanti",
  "sans risque",
  "leader",
  "n°1",
  "numéro 1",
  "100 %",
  "révolutionnaire",
  "meilleur logiciel",
];

const forbiddenJargon = ["tenant", "idempotence", "idempotent", "webhook", "outbox"];

function normalizeCopy(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("fr-FR");
}

export function publicCopyIssues(copy: string): string[] {
  const normalized = normalizeCopy(copy);
  return [...forbiddenClaims, ...forbiddenJargon].filter((term) =>
    normalized.includes(normalizeCopy(term)),
  );
}

export function publicPageCopy(): string {
  const parts: string[] = [];
  for (const principle of publicPrinciples) {
    parts.push(principle.title, principle.detail);
  }
  for (const step of publicSteps) {
    parts.push(step.title, step.detail);
  }
  for (const limit of publicLimits) {
    parts.push(limit.title, limit.detail);
  }
  for (const group of publicCapabilityGroups) {
    parts.push(group.title, group.description);
    for (const capability of group.capabilities) {
      parts.push(capability.title, capability.summary, capability.detail);
    }
  }
  return parts.join(" ");
}
