# RestauManager — règles de travail impératives

Source de vérité : `RestauManager_Cahier_des_charges_v2.docx` (CDC v2, novembre 2026).
Les analyses détaillées, l'ERD et les décisions sont dans `docs/` (local, **jamais poussé**).
Ce fichier est la version opérationnelle, versionnée, des règles qui ne doivent pas être contournées.

## 1. Décision de stack retenue

- Backend : **monolithe modulaire Fastify + TypeScript + PostgreSQL + Prisma** (CDC §5).
- Client : **Next.js en PWA** (console web + mobile installable).
- Flutter et React Native sont **différés** : contrainte matérielle (8 Go RAM) et CDC §11 (« sous réserve d'un prototype court »). Toute réouverture passe par un ADR dans `docs/decisions/`.
- Pas de microservices, pas de seconde base, pas de framework frontend additionnel sans ADR.

## 2. Interdits absolus (aucune exception sans accord explicite)

1. Aucune suppression physique d'une transaction financière confirmée. Correction = annulation, contre-écriture ou remboursement tracé.
2. Aucun `DELETE` dur sur une donnée historique (commande, paiement, stock, audit). Utiliser un statut, une date de fin ou une contre-écriture.
3. Aucun accès à une ressource sans filtre `tenantId` issu du token de session, jamais du corps de requête ni d'un paramètre libre.
4. Aucun montant stocké en `Float` : unités monétaires entières (`*Cents`) + devise explicite.
5. Aucun paiement électronique déclaré payé sans vérification du prestataire. Un webhook doit être authentifié et idempotent.
6. Aucune revente automatique d'un repas : la décision revient à l'exploitant (sécurité alimentaire).
7. Le WebSocket n'est jamais la source de vérité : PostgreSQL + outbox transactionnelle d'abord, resynchronisation HTTP après reconnexion.
8. Aucun secret dans le code, les logs, les URL ou `NEXT_PUBLIC_*`.
9. Aucune migration de base avant validation de l'ERD et des règles métier avec le restaurant pilote (CDC §5.3).
10. Aucune fonctionnalité livrée sans scénario d'acceptation vérifiable (CDC §7.1).
11. Aucune suggestion de production présentée comme une décision : elle est explicable et modifiable.
12. Aucune information critique transmise uniquement par la couleur (CDC §4.4).

## 3. Structure obligatoire

```
api/src/
  modules/<domaine>/        *.routes.ts  *.schema.ts  *.service.ts  *.types.ts
  infrastructure/database|realtime|storage|notifications|payment-providers
  shared/authorization|validation|errors|audit|utils
  app.ts                    construction de l'application
  server.ts                 point d'entrée uniquement
api/prisma/schema.prisma    source de vérité transactionnelle
web/app/                    routes et manifeste PWA
web/features/<domaine>/     services/ + types/ par domaine métier
web/shared/                 hooks, lib, types, utils
web/stores/                 état global minimal
```

Domaines : tenants, establishments, identity, users, catalog, customers, orders, production, inventory, deliveries, payments, cash, expenses, reservations, analytics.

Règles de frontières :
- Un module n'importe jamais un autre module directement ; passer par ses `types.ts` / services ou remonter la dépendance à l'orchestration.
- Validation Zod dans `*.schema.ts`, règles métier dans `*.service.ts`, aucun SQL dans les routes.
- Aucun client mobile natif amorcé « en attendant » sans ADR.

## 4. Modèle de données et règles métier

- Toute donnée métier porte `tenantId` ; quand pertinent, aussi `establishmentId`.
- Commande : 4 dimensions indépendantes (`orderState`, `preparationState`, `fulfilmentState`, `paymentState`). Ne jamais les fusionner en un seul statut.
- Ligne de commande : copier nom, prix et options au moment de la commande (`*Snapshot`). Ne pas relire le catalogue.
- Paiements : plusieurs par commande, séparés de la commande, avec statut propre.
- Stock : historiser les mouvements ; le stock théorique n'est pas une mesure physique certaine.
- Dates : stocker en UTC, afficher dans le fuseau de l'établissement.
- Toute transition sensible est historisée avec auteur, motif et horodatage.

## 5. Sécurité

- HTTPS obligatoire en production, secrets hors dépôt, rotation des tokens de refresh, révocation des sessions.
- Hashage des mots de passe avec Argon2id ou bcrypt paramétré ; MFA recommandé pour propriétaire/admin.
- Contrôle d'accès backend sur tenant, établissement, ressource et action. Le frontend n'est jamais un contrôle de sécurité.
- Validation stricte de toutes les entrées, rate limiting, journal d'audit sur prix, commandes, paiements, remboursements, rôles et paramètres.
- Minimisation des données personnelles, conservation documentée, anonymisation/suppression selon le droit applicable.
- Aucune donnée de carte bancaire sensible stockée : utiliser l'adaptateur du prestataire.

## 6. Qualité et production

- Tranche verticale complète avant multiplication des écrans : règles → modèle → API → interface → tests → validation terrain.
- `npm run typecheck`, `npm test`, `npm run build` au vert avant toute fusion.
- CI obligatoire : lint, typecheck, tests, `prisma validate`, `prisma format --check`.
- Environnements séparés : développement, staging, production. Migrations via `prisma migrate deploy`, jamais `db push` en production.
- Sauvegardes hors instance principale et exercice de restauration régulier (CDC §4.2).
- Objectifs p95/p99 à mesurer par catégorie d'API ; RPO/RTO à fixer après choix de l'hébergement.
- Dépendances : `npm audit` à chaque incrément ; toute vulnérabilité critique bloque la mise en production.

## 7. Design et ergonomie

- Français d'abord, terminologie simple, mobile-first, écrans lisibles en pleine lumière.
- Actions fréquentes en peu d'étapes ; confirmation claire des actions sensibles.
- Interface cuisine lisible à distance ; caisse adaptée au tactile.
- Cibles tactiles confortables, contraste suffisant, feedback visible hors ligne.
- Hors ligne : consultation et brouillons locaux autorisés ; confirmation avec clé idempotente ; jamais « payé » sans confirmation serveur.

## 8. Commandes utiles

```bash
cp .env.example .env                 # puis remplacer les valeurs de développement
docker compose up -d --build         # PostgreSQL + API + web
docker compose ps                    # santé des trois services
curl http://localhost:4000/health/ready
cd api && npm run db:generate && npm run db:validate
cd api && npm run typecheck && npm test && npm run build
cd web && npm run lint && npm run typecheck && npm run build
```

## 9. Definition of done

Un incrément est terminé seulement si : scénario d'acceptation coché, types et tests au vert, audit et isolation tenant couverts, documentation des décisions mise à jour dans `docs/`, et retour du restaurant pilote enregistré.

## 10. Méthode de recommandation

Toute proposition de décision (architecture, règles métier, priorisation, ergonomie) est présentée avec : options comparées, recommandation explicite, raison du choix, preuve d'usage dans des systèmes existants ou des normes établies, adaptation aux contraintes du projet (8 Go RAM, développeur solo, réseau et courant instables) et au contexte Bénin/UEMOA (XOF sans décimale, mobile money, USSD, réseau d'agents), conditions et coût du retour en arrière.

Une recommandation reste une suggestion tant que le restaurant pilote ne l'a pas confirmée. La trace des recommandations et des réponses terrain est tenue dans `docs/` ; toute décision retenue est reportée dans un ADR de `docs/decisions/` puis, si elle modifie une règle impérative, dans ce fichier.
