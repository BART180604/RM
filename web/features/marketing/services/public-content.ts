import type {
  CapabilityState,
  PublicBuilderPoint,
  PublicCapability,
  PublicCapabilityGroup,
  PublicFaqItem,
  PublicLink,
  PublicLimit,
  PublicPrinciple,
  PublicProblem,
  PublicProfile,
  PublicSolution,
  PublicStep,
} from "../types/public.types";

export const publicNavigation: PublicLink[] = [
  { href: "/", label: "Accueil" },
  { href: "/fonctionnalites", label: "La plateforme" },
  { href: "/#identite", label: "Votre identité" },
  { href: "/onboarding", label: "Mise en route" },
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
    title: "Quatre états. Zéro confusion.",
    detail:
      "Commande, préparation, service et paiement restent quatre infos distinctes. Une table servie avant d'avoir payé, ce n'est pas une anomalie : c'est un service normal.",
  },
  {
    id: "montants",
    index: "02",
    title: "Des prix en francs entiers",
    detail:
      "1 500 F, jamais 1 500,00. Les montants restent en francs CFA, sans décimale inventée ni total approximatif présenté comme une caisse.",
  },
  {
    id: "decision",
    index: "03",
    title: "L'humain tranche",
    detail:
      "Les suggestions de production et de stock se corrigent. Un invendu n'est ni revendu ni jeté tout seul : l'exploitant décide, avec un motif et une trace.",
  },
  {
    id: "telephone",
    index: "04",
    title: "Le téléphone d'abord",
    detail:
      "Des écrans lisibles debout, en pleine lumière, avec de vraies cibles tactiles. L'ordinateur reste un confort, pas une obligation.",
  },
];

export const publicSteps: PublicStep[] = [
  {
    id: "configurer",
    index: "01",
    title: "On installe le décor",
    detail:
      "Sept étapes guidées : activité, établissement, premiers plats, moyens de paiement, équipe si besoin. Chaque choix se modifie ensuite.",
  },
  {
    id: "servir",
    index: "02",
    title: "On tient le service",
    detail:
      "Commandes, production, livraisons et caisse avancent ensemble. Les états ne se mélangent pas, et chaque geste sensible laisse une trace.",
  },
  {
    id: "lire",
    index: "03",
    title: "On lit la journée",
    detail:
      "Le journal sépare les commandes confirmées, les encaissements confirmés, les paiements en attente et les pertes. Sans arrondir l'histoire.",
  },
];

export const publicLimits: PublicLimit[] = [
  {
    id: "paiements",
    title: "Pas de faux paiement",
    detail:
      "Un mobile money en attente reste en attente. Il ne passe à « payé » qu'avec la confirmation du prestataire, jamais sur un simple clic.",
  },
  {
    id: "appareil",
    title: "Rien ne quitte cet appareil",
    detail:
      "Les données d'exemple et les saisies restent sur cet appareil. Aucun compte n'est créé et aucune donnée n'est transmise.",
  },
  {
    id: "invitations",
    title: "Pas d'invitation fantôme",
    detail:
      "Une adresse de collaborateur peut être préparée. Aucun message n'est envoyé et aucun compte n'est créé.",
  },
  {
    id: "invendus",
    title: "Pas de revente automatique",
    detail:
      "Le sort d'un invendu reste une décision de l'exploitant. La sécurité alimentaire ne se délègue pas à un bouton.",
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
          "La recherche ignore les accents. Les fiches d'exemple sont signalées ; la durée de conservation reste à décider avec le restaurant.",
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
          "Une recette affiche un coût entier en francs CFA et la source de son calcul.",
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
        title: "Exports CSV sur cet appareil",
        summary:
          "Les exports sont générés sur cet appareil, sans envoi de fichier.",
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
      "Préparer le restaurant pas à pas, en disant clairement ce qui reste à brancher.",
    capabilities: [
      {
        id: "configuration-guidee",
        title: "Configuration guidée en sept étapes",
        summary:
          "Activité, établissement, premiers plats, paiements, équipe puis récapitulatif.",
        detail:
          "Chaque étape reste modifiable. La configuration enregistre les choix sur cet appareil et les reporte dans les réglages.",
        state: "apercu",
        icon: "settings",
        href: "/onboarding",
      },
      {
        id: "parametres",
        title: "Des réglages, pas des droits",
        summary:
          "Les réglages préparent les choix sans donner de droit réel.",
        detail:
          "Cet appareil ne décide jamais des rôles ni des accès. Le contrôle final sera fait par le service, jamais par cet écran.",
        state: "apercu",
        icon: "settings",
        href: "/parametres",
      },
      {
        id: "connexion-espace",
        title: "Accès à l'espace",
        summary:
          "Le parcours présente les étapes d'accès et mène à la configuration de l'établissement.",
        detail:
          "Aucun mot de passe n'est vérifié et aucun compte n'est créé à cette étape. La récupération et la déconnexion à distance ne sont pas disponibles.",
        state: "apercu",
        icon: "key",
        href: "/connexion",
      },
      {
        id: "invitations",
        title: "Invitation de collaborateur",
        summary:
          "Une adresse peut être préparée sur cet appareil, sans envoi ni création de compte.",
        detail:
          "L'envoi réel, l'acceptation et l'attribution des rôles viendront avec le service d'identité, après validation.",
        state: "differe",
        icon: "team",
      },
      {
        id: "mot-de-passe",
        title: "Mot de passe oublié",
        summary:
          "La demande et la définition d'un nouveau mot de passe restent pour plus tard.",
        detail:
          "Ces parcours exigent des liens à durée limitée et une déconnexion à distance. Ils ne sont pas disponibles.",
        state: "differe",
        icon: "key",
      },
      {
        id: "integrations",
        title: "Intégrations de paiement",
        summary:
          "Le mobile money et la carte seront reliés au moment de la mise en service.",
        detail:
          "La confirmation viendra d'un message signé du prestataire, sans doublon possible. Aucun paiement ne sera déclaré reçu sans cette confirmation.",
        state: "differe",
        icon: "finance",
      },
    ],
  },
];

export const capabilityStateLabels: Record<CapabilityState, string> = {
  apercu: "À découvrir",
  "a-valider": "À confirmer",
  differe: "Prévu",
};

export const capabilityStateDetails: Record<CapabilityState, string> = {
  apercu: "Parcours consultable avec des données d'exemple signalées.",
  "a-valider": "L'écran existe ; l'usage reste à confirmer avec le restaurant.",
  differe: "Parcours prévu pour une prochaine étape.",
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

const forbiddenJargon = [
  "tenant",
  "idempotence",
  "idempotent",
  "webhook",
  "outbox",
  "serveur",
  "backend",
  "migration",
  "localstorage",
  "navigateur",
  "session",
  "authentification",
  "xof",
];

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
  for (const problem of publicProblems) {
    parts.push(problem.title, problem.detail);
  }
  for (const solution of publicSolutions) {
    parts.push(solution.title, solution.detail);
  }
  for (const profile of publicProfiles) {
    parts.push(profile.label, profile.detail);
  }
  for (const point of publicBuilderPoints) {
    parts.push(point.title, point.detail);
  }
  for (const item of publicFaqItems) {
    parts.push(item.question, item.answer);
  }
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
  parts.push(
    ...publicNavigation.map((link) => link.label),
    ...Object.values(capabilityStateLabels),
    ...Object.values(capabilityStateDetails),
  );
  return parts.join(" ");
}

export const publicProblems: PublicProblem[] = [
  {
    id: "dispersion",
    title: "Tout est éparpillé",
    detail:
      "Un carnet pour les commandes, un tableur pour la caisse, un groupe de messages pour la cuisine. Le service avance, mais personne ne voit la même journée.",
  },
  {
    id: "etats",
    title: "Les états se confondent",
    detail:
      "Une commande servie mais pas encore payée passe pour une erreur. Un plat prêt qui attend sa table devient introuvable.",
  },
  {
    id: "montants",
    title: "Les montants dérivent",
    detail:
      "Des décimales inventées, des totaux recopiés à la main, un encaissement en attente compté comme reçu.",
  },
  {
    id: "invendu",
    title: "L'invendu décide tout seul",
    detail:
      "Un reste est revendu ou jeté sans que l'exploitant ait tranché. Le stock théorique devient une vérité qu'il n'est pas.",
  },
];

export const publicSolutions: PublicSolution[] = [
  {
    id: "un-poste",
    title: "Un seul poste de travail",
    detail:
      "Commandes, production, stocks, livraisons, caisse et rapports partagent les mêmes écritures.",
  },
  {
    id: "etats-separes",
    title: "Quatre états séparés",
    detail:
      "Commande, préparation, service et paiement avancent chacun à leur rythme, sans se mélanger.",
  },
  {
    id: "trace",
    title: "Chaque correction laisse une trace",
    detail:
      "On annule, on contre-passe, on rembourse. On n'efface pas une ligne déjà écrite.",
  },
  {
    id: "decision",
    title: "L'exploitant tranche",
    detail:
      "Les suggestions se corrigent. Un invendu attend une décision, pas une revente automatique.",
  },
];

export const publicProfiles: PublicProfile[] = [
  {
    id: "restaurant",
    label: "Restaurant",
    detail: "Salle, réservations, additions et carte à tenir.",
  },
  {
    id: "maquis",
    label: "Maquis & bar",
    detail: "Des commandes rapides, une caisse suivie et une petite équipe.",
  },
  {
    id: "chef",
    label: "Chef indépendant",
    detail: "Une carte courte, une production maîtrisée et un site à son nom.",
  },
  {
    id: "emporter",
    label: "À emporter & livraison",
    detail: "Des tournées suivies sans perdre le fil de la cuisine.",
  },
];

export const publicBuilderPoints: PublicBuilderPoint[] = [
  {
    id: "template",
    title: "Un modèle pour la composition",
    detail:
      "Luxury Dining aujourd'hui, d'autres univers ensuite. Changer de modèle ne fait pas perdre les contenus compatibles.",
  },
  {
    id: "theme",
    title: "Un thème pour l'apparence",
    detail:
      "Couleurs, typographies et surfaces se choisissent séparément. On peut changer d'apparence sans changer de composition.",
  },
  {
    id: "configuration",
    title: "Une configuration par restaurant",
    detail:
      "Nom, logo, textes, photos, sections, coordonnées : tout est propre à la maison, jamais écrit dans le moteur.",
  },
];

export const publicFaqItems: PublicFaqItem[] = [
  {
    id: "donnees",
    question: "Où sont conservées mes données ?",
    answer:
      "Vos données sont enregistrées dans votre espace, isolées par restaurant. Le site public ne montre que ce que vous décidez de publier.",
  },
  {
    id: "paiement",
    question: "Un paiement mobile money peut-il apparaître « payé » tout de suite ?",
    answer:
      "Non. Un paiement électronique reste en attente tant que le prestataire ne l'a pas confirmé. Aucun bouton ne simule cette confirmation.",
  },
  {
    id: "reservations",
    question: "Faut-il utiliser les réservations et le plan de salle ?",
    answer:
      "Non. Ce sont des modules facultatifs : une activité de livraison ou à emporter peut fonctionner sans aucune table.",
  },
  {
    id: "correction",
    question: "Comment corriger une erreur de commande ou de caisse ?",
    answer:
      "Par une correction tracée : annulation, contre-écriture, remboursement ou mouvement inverse. Aucune transaction confirmée n'est supprimée.",
  },
  {
    id: "site",
    question: "Mon restaurant aura-t-il son propre site ?",
    answer:
      "Oui. Chaque établissement dispose de son espace public avec sa propre identité, son menu et ses informations, généré à partir des mêmes modèles que les autres.",
  },
  {
    id: "hors-ligne",
    question: "Cela fonctionne-t-il sans connexion ?",
    answer:
      "L'application s'installe sur le téléphone et garde les pages déjà ouvertes. Les saisies restent sur l'appareil et une confirmation du prestataire n'est jamais inventée hors ligne.",
  },
];
