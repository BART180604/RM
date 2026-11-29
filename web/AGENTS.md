<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# RestauManager — client web

- Lire `../AGENTS.md` avant toute modification : règles produit, sécurité et architecture.
- Le client cible est une PWA Next.js. Flutter et React Native sont des options différées, documentées dans `docs/decisions/`.
- Limitations matérielles connues : 8 Go de RAM. Ne pas introduire d'outil qui alourdit significativement le build.
- Un domaine métier = un dossier dans `features/`, avec `services/` et `types/`. Aucune règle métier dans les composants.
- Les montants manipulés sont des unités monétaires entières ; jamais de `Float` pour l'argent.
- Ne jamais stocker de secret dans `NEXT_PUBLIC_*`.
