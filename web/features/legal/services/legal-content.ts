import { localDataStores } from "@/shared/utils/local-data";

export type LegalBlock =
  | { kind: "paragraph"; text: string }
  | { kind: "list"; items: string[] }
  | { kind: "note"; tone: "info" | "warning"; text: string }
  | { kind: "table"; head: string[]; rows: string[][] };

export type LegalSection = {
  id: string;
  title: string;
  blocks: LegalBlock[];
};

export type LegalDocument = {
  slug: string;
  code: string;
  eyebrow: string;
  title: string;
  lede: string;
  updatedAt: string;
  summary: string[];
  sections: LegalSection[];
};

const templateNote: LegalBlock = {
  kind: "note",
  tone: "warning",
  text: "Modèle de document : il doit être relu et validé par un professionnel du droit avant toute exploitation commerciale. Les champs entre crochets sont à compléter par l'exploitant.",
};

const noServerNote: LegalBlock = {
  kind: "note",
  tone: "info",
  text: "Dans cette version d'aperçu, les données métier restent dans le stockage local de votre navigateur. Aucune donnée métier n'est envoyée à un serveur ; l'hébergement qui sert les pages peut seulement journaliser des requêtes techniques (adresse IP, date, adresse demandée), selon sa configuration.",
};

const dataTable: LegalBlock = {
  kind: "table",
  head: ["Espace", "Ce qui peut être enregistré", "Donnée personnelle"],
  rows: localDataStores.map((store) => [
    store.label,
    store.purpose,
    store.personal ? "Oui" : "Non",
  ]),
};

export const legalDocuments: Record<string, LegalDocument> = {
  mentions: {
    slug: "mentions-legales",
    code: "LÉG-01",
    eyebrow: "Le cadre · mentions légales",
    title: "Qui parle, où, et sous quel nom.",
    lede: "Les informations d'identification de l'éditeur et de l'hébergement du site.",
    updatedAt: "6 décembre 2026",
    summary: [
      "RestauManager est une application de gestion de restaurant en cours de développement.",
      "Aucune donnée métier n'est envoyée à un serveur depuis l'application.",
      "Les coordonnées complètes de l'éditeur restent à compléter avant mise en ligne.",
    ],
    sections: [
      {
        id: "editeur",
        title: "01 · Éditeur du site",
        blocks: [
          {
            kind: "paragraph",
            text: "Le site et l'application RestauManager sont édités par [À compléter : raison sociale], [forme juridique], immatriculée sous le numéro [RCCM / IFU], dont le siège se situe à [adresse complète], Bénin.",
          },
          {
            kind: "paragraph",
            text: "Responsable de la publication : [À compléter : nom et qualité]. Contact : [À compléter : adresse électronique et téléphone].",
          },
          templateNote,
        ],
      },
      {
        id: "hebergement",
        title: "02 · Hébergement",
        blocks: [
          {
            kind: "paragraph",
            text: "Le site est hébergé par [À compléter : nom de l'hébergeur], [adresse], [téléphone]. L'hébergeur peut conserver des journaux techniques de connexion pendant la durée prévue dans sa propre politique.",
          },
          noServerNote,
        ],
      },
      {
        id: "propriete",
        title: "03 · Propriété intellectuelle",
        blocks: [
          {
            kind: "paragraph",
            text: "L'interface, les textes, les composants visuels et le code de RestauManager restent protégés par le droit de la propriété intellectuelle. Une ressource est réutilisable seulement avec l'accord écrit de l'éditeur ou dans les cas prévus par la loi.",
          },
          {
            kind: "paragraph",
            text: "Les photographies d'illustration proviennent d'Unsplash et restent soumises à leur licence d'origine ; leur crédit est affiché lorsqu'il est requis. Les marques et logos cités appartiennent à leurs titulaires.",
          },
        ],
      },
      {
        id: "responsabilite",
        title: "04 · Limites de responsabilité",
        blocks: [
          {
            kind: "paragraph",
            text: "L'aperçu est fourni « en l'état », sans garantie de disponibilité ni d'exactitude des exemples fictifs affichés. Les écrans ne remplacent ni une comptabilité légale, ni un conseil juridique, fiscal ou sanitaire.",
          },
          {
            kind: "paragraph",
            text: "Ces limites ne s'appliquent pas aux obligations impératives prévues par la loi, notamment envers les consommateurs.",
          },
        ],
      },
      {
        id: "donnees",
        title: "05 · Données personnelles et cookies",
        blocks: [
          {
            kind: "paragraph",
            text: "Le détail des données conservées, de leur durée et de vos droits figure dans la politique de confidentialité et la politique cookies. Aucun cookie publicitaire ou analytique n'est déposé.",
          },
        ],
      },
      {
        id: "droit",
        title: "06 · Droit applicable",
        blocks: [
          {
            kind: "paragraph",
            text: "Le cadre de référence est le droit [À compléter : béninois / français], sans écarter les droits impératifs dont vous bénéficiez dans votre pays de résidence. Les voies de recours et tribunaux compétents restent à préciser avec un conseil juridique.",
          },
        ],
      },
    ],
  },

  confidentialite: {
    slug: "confidentialite",
    code: "LÉG-02",
    eyebrow: "Le cadre · confidentialité",
    title: "Vos données, sur votre appareil.",
    lede: "Politique de confidentialité : ce qui est conservé, pourquoi, pendant combien de temps, et comment le faire effacer.",
    updatedAt: "6 décembre 2026",
    summary: [
      "Aucune donnée métier n'est transmise à un serveur par l'application.",
      "Aucun traceur publicitaire, aucun profilage, aucune revente.",
      "Export et effacement accessibles dans Paramètres › Données personnelles.",
      "Droits RGPD détaillés, avec les autorités à saisir si besoin.",
    ],
    sections: [
      {
        id: "responsable",
        title: "01 · Responsable du traitement",
        blocks: [
          {
            kind: "paragraph",
            text: "Le responsable est [À compléter : raison sociale et adresse]. Pour toute question ou pour exercer un droit, écrivez à [À compléter : adresse électronique de contact]. Le restaurant qui utilise l'application reste responsable des données de ses clients et de son équipe qu'il choisit de saisir.",
          },
        ],
      },
      {
        id: "principe",
        title: "02 · Le principe : le minimum utile",
        blocks: [
          {
            kind: "paragraph",
            text: "L'application ne collecte que ce qui est saisi volontairement pour rendre le service : une commande, une fiche client, une réservation, une dépense, un réglage. Les champs facultatifs restent facultatifs, et les écrans signalent ce qui n'est pas vérifié.",
          },
          noServerNote,
        ],
      },
      {
        id: "conservation",
        title: "03 · Ce qui est conservé",
        blocks: [
          dataTable,
          {
            kind: "paragraph",
            text: "Durée : ces données restent sur l'appareil jusqu'à ce que vous les effaciez depuis Paramètres › Données personnelles, ou que vous vidiez le stockage du navigateur. Aucune sauvegarde distante n'existe.",
          },
        ],
      },
      {
        id: "bases",
        title: "04 · Pourquoi et sur quelle base",
        blocks: [
          {
            kind: "list",
            items: [
              "Exécution du service demandé : afficher et conserver vos commandes, réservations, paiements et réglages sur l'appareil.",
              "Consentement : lorsque vous validez volontairement l'enregistrement d'informations personnelles dans un formulaire.",
              "Intérêt légitime limité : afficher des exemples fictifs pour illustrer les écrans, sans aucune donnée réelle.",
              "Obligation légale : lorsque la loi impose de conserver un document, par exemple une trace comptable dans la version exploitée.",
            ],
          },
        ],
      },
      {
        id: "destinataires",
        title: "05 · Destinataires et outils tiers",
        blocks: [
          {
            kind: "paragraph",
            text: "Aucun sous-traitant, aucun outil d'analyse d'audience, aucun réseau publicitaire, aucune revente. Le site n'embarque pas de script tiers ; les polices d'écriture sont téléchargées au moment de la construction puis servies par le site lui-même, sans appel à Google au chargement d'une page.",
          },
          {
            kind: "paragraph",
            text: "Si l'hébergeur du site tient des journaux techniques, il les conserve sous sa propre responsabilité, pour la durée de sa politique. Aucun transfert de données métier hors de votre appareil n'a lieu depuis l'application.",
          },
        ],
      },
      {
        id: "transferts",
        title: "06 · Transferts hors de votre pays",
        blocks: [
          {
            kind: "paragraph",
            text: "Les données métier ne quittent pas l'appareil : il n'y a donc pas de transfert vers un pays tiers les concernant. La page publique, elle, est servie par un hébergement à localiser et à documenter avec le prestataire retenu.",
          },
        ],
      },
      {
        id: "droits",
        title: "07 · Vos droits",
        blocks: [
          {
            kind: "list",
            items: [
              "Accès et copie : bouton « Exporter mes données » (fichier JSON lisible).",
              "Rectification : modifiez la fiche concernée dans l'application.",
              "Effacement : bouton « Effacer et repartir à zéro » (action définitive, après confirmation écrite).",
              "Portabilité : l'export JSON est réutilisable dans un autre outil.",
              "Opposition, limitation, retrait du consentement : ne saisissez plus la donnée, ou effacez-la, puis écrivez au contact indiqué.",
              "Réclamation : autorité de contrôle compétente, par exemple la CNIL (France) ou l'APDP (Bénin).",
            ],
          },
          {
            kind: "paragraph",
            text: "Une demande envoyée à l'éditeur ne remplace pas l'effacement immédiat possible depuis l'application : c'est ce bouton qui agit vraiment sur cet appareil.",
          },
        ],
      },
      {
        id: "securite",
        title: "08 · Sécurité",
        blocks: [
          {
            kind: "paragraph",
            text: "Les données restent dans le stockage du navigateur, protégées par les mécanismes de l'appareil et de son navigateur. Cet aperçu ne gère ni mot de passe, ni session distante. En production, l'accès au serveur devra passer par HTTPS, des secrets hors du dépôt et un contrôle d'accès par restaurant et par rôle.",
          },
          {
            kind: "paragraph",
            text: "Toute personne ayant accès à l'appareil peut lire les données locales : verrouillez le téléphone ou l'ordinateur, et n'utilisez pas un navigateur partagé pour des informations sensibles.",
          },
        ],
      },
      {
        id: "mineurs",
        title: "09 · Mineurs",
        blocks: [
          {
            kind: "paragraph",
            text: "L'application est un outil de gestion destiné aux professionnels. Elle n'est pas conçue pour des enfants et ne collecte aucune donnée de manière cachée. Une fiche concernant un mineur ne doit être saisie qu'avec l'accord de son représentant légal.",
          },
        ],
      },
      {
        id: "evolution",
        title: "10 · Évolution de cette politique",
        blocks: [
          {
            kind: "paragraph",
            text: "Toute nouvelle fonction qui collecterait ou transmettrait des données devra mettre à jour cette page avant sa mise en service, et demander un consentement si la base légale l'exige.",
          },
          templateNote,
        ],
      },
    ],
  },

  conditions: {
    slug: "conditions-generales",
    code: "LÉG-03",
    eyebrow: "Le cadre · conditions générales",
    title: "Un aperçu, pas une promesse de logiciel fini.",
    lede: "Conditions générales d'utilisation et de vente : le cadre de l'usage de l'aperçu RestauManager.",
    updatedAt: "6 décembre 2026",
    summary: [
      "L'aperçu est mis à disposition pour découvrir les écrans et les règles métier.",
      "Aucune vente en ligne, aucun paiement, aucun abonnement n'est traité aujourd'hui.",
      "Les données restent sur l'appareil et peuvent être effacées à tout moment.",
    ],
    sections: [
      {
        id: "objet",
        title: "01 · Objet",
        blocks: [
          {
            kind: "paragraph",
            text: "Les présentes conditions régissent l'utilisation de l'aperçu RestauManager, application de gestion de restaurant (commandes, production, stocks, livraisons, caisse) éditée par [À compléter]. En utilisant l'aperçu, vous acceptez ces conditions ; si vous ne les acceptez pas, quittez simplement le site.",
          },
        ],
      },
      {
        id: "apercu",
        title: "02 · Un aperçu en cours de développement",
        blocks: [
          {
            kind: "paragraph",
            text: "Les écrans, exemples et textes peuvent changer, disparaître ou contenir des erreurs. Les données affichées comme « Exemple » sont fictives. Aucune garantie de résultat commercial, comptable ou sanitaire n'est donnée.",
          },
          {
            kind: "paragraph",
            text: "Les prix, stocks, suggestions de production et états de commande restent des aides à la décision : le restaurateur décide et vérifie.",
          },
        ],
      },
      {
        id: "vente",
        title: "03 · Vente et paiement",
        blocks: [
          {
            kind: "paragraph",
            text: "Aucune vente à distance n'est proposée aujourd'hui : pas de panier, pas de paiement en ligne, pas d'abonnement prélevé. Les encaissements enregistrés dans l'aperçu restent des saisies locales, sans mouvement d'argent réel.",
          },
          {
            kind: "paragraph",
            text: "Si une offre payante voit le jour, la partie CGV, les prix, les moyens de paiement et les conditions de rétractation devront être complétés et validés avant sa mise en ligne.",
          },
        ],
      },
      {
        id: "acces",
        title: "04 · Accès et compte",
        blocks: [
          {
            kind: "paragraph",
            text: "L'aperçu ne crée pas de compte distant et ne demande pas de mot de passe. Un espace « Connexion » existe pour présenter le parcours ; il ne vérifie aucune identité. Aucune promesse de disponibilité continue n'est faite.",
          },
        ],
      },
      {
        id: "usage",
        title: "05 · Utilisation acceptable",
        blocks: [
          {
            kind: "list",
            items: [
              "Ne pas saisir de données de carte bancaire, de mot de passe ou de contenu illégal.",
              "Ne pas tenter de contourner les contrôles ni d'automatiser un usage abusif.",
              "Ne pas présenter les exemples de l'aperçu comme des résultats réels ou vérifiés.",
              "Respecter les droits des personnes dont vous saisissez les informations.",
            ],
          },
        ],
      },
      {
        id: "donnees",
        title: "06 · Vos données",
        blocks: [
          {
            kind: "paragraph",
            text: "Les données restent dans votre navigateur. Vous en gardez la maîtrise : export et effacement sont disponibles dans Paramètres › Données personnelles. La politique de confidentialité détaille les droits et les durées.",
          },
        ],
      },
      {
        id: "propriete",
        title: "07 · Propriété intellectuelle",
        blocks: [
          {
            kind: "paragraph",
            text: "L'aperçu est concédé pour un usage personnel ou interne à votre restaurant. Aucune cession de droit n'est consentie. Toute reproduction, revente ou décompilation non autorisée est interdite, sauf exceptions légales.",
          },
        ],
      },
      {
        id: "responsabilite",
        title: "08 · Responsabilité",
        blocks: [
          {
            kind: "paragraph",
            text: "L'éditeur ne peut être tenu responsable des décisions prises à partir de l'aperçu ni d'une perte de données locales due au navigateur ou à l'appareil. Cette limitation ne s'applique pas aux dommages causés par une faute lourde de l'éditeur, ni aux droits impératifs du consommateur.",
          },
        ],
      },
      {
        id: "litiges",
        title: "09 · Réclamations et litiges",
        blocks: [
          {
            kind: "paragraph",
            text: "Une réclamation peut être écrite à [À compléter : contact]. À défaut d'accord amiable, vous pouvez saisir l'autorité ou le tribunal compétent selon la loi applicable. Un consommateur de l'Union européenne peut aussi utiliser le médiateur de la consommation compétent.",
          },
        ],
      },
      {
        id: "droit",
        title: "10 · Droit applicable",
        blocks: [
          {
            kind: "paragraph",
            text: "Le droit applicable et la juridiction compétente restent à confirmer : [À compléter, par exemple « droit béninois »]. Les droits impératifs protégeant les consommateurs de votre pays de résidence restent en tout état de cause applicables.",
          },
          templateNote,
        ],
      },
    ],
  },

  retractation: {
    slug: "retractation",
    code: "LÉG-04",
    eyebrow: "Le cadre · rétractation",
    title: "Changer d'avis reste un droit.",
    lede: "Le rappel du droit de rétractation, son état actuel dans l'aperçu et le formulaire type pour l'exercer.",
    updatedAt: "6 décembre 2026",
    summary: [
      "Aucun paiement n'est encaissé aujourd'hui : rien n'est encore à rétracter.",
      "Le rappel des règles (14 jours) est prêt pour la future offre payante.",
      "Le formulaire type est fourni en bas de page.",
    ],
    sections: [
      {
        id: "droit",
        title: "01 · Le droit de rétractation en bref",
        blocks: [
          {
            kind: "paragraph",
            text: "Lorsqu'un contrat est conclu à distance avec un consommateur, celui-ci peut en principe se rétracter dans les 14 jours suivant la conclusion (ou la réception), sans motif ni pénalité. Le professionnel rembourse ensuite sous 14 jours. Ce rappel s'inspire du droit français (articles L221-18 et suivants du code de la consommation) et des règles européennes ; les modalités exactes dépendent du pays.",
          },
        ],
      },
      {
        id: "etat",
        title: "02 · Aujourd'hui dans l'aperçu",
        blocks: [
          {
            kind: "paragraph",
            text: "Aucun bien ou service n'est vendu ici, aucun paiement n'est demandé, aucun abonnement n'est souscrit. Il n'y a donc rien à rétracter pour l'instant. Les données locales peuvent être effacées immédiatement depuis Paramètres › Données personnelles.",
          },
        ],
      },
      {
        id: "exceptions",
        title: "03 · Exceptions à connaître",
        blocks: [
          {
            kind: "list",
            items: [
              "Service pleinement exécuté avec votre accord avant la fin du délai.",
              "Contenu numérique fourni immédiatement avec votre accord exprès et renoncement au droit.",
              "Biens confectionnés selon vos spécifications ou nettement personnalisés.",
              "Biens périssables ou scellés ouverts pour raisons d'hygiène.",
              "Réservations d'hébergement, de restauration ou de loisirs pour une date déterminée en tant qu'activité de loisirs (règles variables selon le pays).",
            ],
          },
          {
            kind: "paragraph",
            text: "Ces exceptions ne dispensent jamais d'informer clairement le consommateur avant l'achat.",
          },
        ],
      },
      {
        id: "exercer",
        title: "04 · Comment l'exercer",
        blocks: [
          {
            kind: "paragraph",
            text: "Le jour où une offre payante existera : écrivez à [À compléter : contact] ou utilisez le formulaire ci-dessous, avec votre nom, l'adresse de souscription et, si possible, la référence de commande. Une déclaration claire sur un support durable suffit.",
          },
          {
            kind: "paragraph",
            text: "Le remboursement utilisera le même moyen de paiement que celui de l'achat, sauf accord différent, dans les 14 jours suivant la réception de la demande.",
          },
        ],
      },
      {
        id: "formulaire",
        title: "05 · Formulaire type",
        blocks: [
          {
            kind: "paragraph",
            text: "À l'attention de RestauManager, [adresse à compléter], [adresse électronique à compléter] :",
          },
          {
            kind: "list",
            items: [
              "Je vous notifie par la présente ma rétractation du contrat portant sur la prestation suivante : [à préciser].",
              "Commandé le : [date] / reçu le : [date].",
              "Nom du consommateur : [nom].",
              "Adresse : [adresse].",
              "Date : [date].",
              "Signature (uniquement si papier) : …",
            ],
          },
          templateNote,
        ],
      },
    ],
  },

  cookies: {
    slug: "cookies",
    code: "LÉG-05",
    eyebrow: "Le cadre · cookies et stockage",
    title: "Zéro cookie de suivi. Un stockage local utile.",
    lede: "Ce que le site dépose réellement dans votre navigateur, et comment tout effacer.",
    updatedAt: "6 décembre 2026",
    summary: [
      "Aucun cookie publicitaire ou analytique n'est déposé.",
      "Le stockage local sert uniquement à conserver vos saisies sur l'appareil.",
      "Effacement en un endroit : Paramètres › Données personnelles.",
    ],
    sections: [
      {
        id: "cookies",
        title: "01 · Cookies",
        blocks: [
          {
            kind: "paragraph",
            text: "RestauManager ne dépose aucun cookie : ni mesure d'audience, ni publicité, ni bouton social, ni identifiant de visiteur. C'est pourquoi aucun choix « accepter / refuser » n'est demandé : il n'y aurait rien à accepter.",
          },
          {
            kind: "paragraph",
            text: "Le bandeau affiché une fois est purement informatif. Il mémorise seulement que vous l'avez lu, dans le stockage local, et ne conditionne aucune fonction du site.",
          },
        ],
      },
      {
        id: "stockage",
        title: "02 · Stockage local",
        blocks: [
          dataTable,
          {
            kind: "paragraph",
            text: "Ces espaces utilisent localStorage et IndexedDB, pas des cookies : ils ne sont pas envoyés au serveur à chaque requête. Ils restent sur l'appareil jusqu'à suppression manuelle.",
          },
        ],
      },
      {
        id: "effacer",
        title: "03 · Effacer",
        blocks: [
          {
            kind: "list",
            items: [
              "Paramètres › Données personnelles : export JSON, puis effacement complet en un geste confirmé.",
              "Navigateur : réglages de confidentialité, « effacer les données de site » pour ce domaine.",
              "Navigation privée : tout disparaît à la fermeture de la fenêtre.",
            ],
          },
        ],
      },
      {
        id: "tiers",
        title: "04 · Outils tiers",
        blocks: [
          {
            kind: "paragraph",
            text: "Aucun outil tiers n'est chargé : pas d'analytics, pas de média social, pas de carte, pas de chatbot. Les polices sont auto-hébergées et les images sont servies par le site. Les crédits des photos d'illustration restent affichés lorsqu'ils sont requis.",
          },
          noServerNote,
        ],
      },
      {
        id: "contact",
        title: "05 · Contact",
        blocks: [
          {
            kind: "paragraph",
            text: "Pour une question sur ce stockage : [À compléter : adresse électronique de contact]. Pour vos autres droits : politique de confidentialité.",
          },
          templateNote,
        ],
      },
    ],
  },
};
