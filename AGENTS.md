# AGENTS.md — wisal-front

Instructions pour toute IA ou tout développeur qui travaille sur ce dépôt (site public Wisal). À lire en entier avant d'écrire du code.

## Contexte
Wisal est une plateforme web pour les professionnels du dentaire au Maroc, dont l'objectif est de **générer des leads**. Ce dépôt est le site public. L'API est dans `bicher20/wisal-backend`, le back-office dans `bicher20/wisal-admin`.

**La documentation de référence est dans `bicher20/wisal-backend/docs/`** — lire d'abord `00-decisions.md`, puis `02-cahier-technique.md`. En cas de doute, elle fait foi.

Langue : **français uniquement** (décision du 17/12/2026 : pas d'arabe ni de darija prévus).

## Phases
1. **Phase 1 : Immo, Transfer, Finance, Equip** (+ accueil, compte, profil cabinet, tableau de bord)
2. Phase 2 : Career, Academy
3. Phase 3 : Design, Build, Supply, Campus, Lab, Media
La plateforme sera lancée publiquement avec toutes les rubriques ; le développement suit cet ordre, chaque phase terminée et testée avant la suivante.

## Stack
Next.js 16 (App Router), React 19, TypeScript strict, Tailwind CSS 4, **HeroUI v3** (piste B retenue le 17/12/2026, restylé aux couleurs Wisal), Phosphor Icons, TanStack Query, nuqs (filtres dans l'URL), Leaflet pour les cartes. Liste complète : `wisal-backend/docs/08-ui-ux-bibliotheques.md`. Rendu serveur pour toutes les pages publiques. Images via `next/image` uniquement.

## Design — règles obligatoires
Style **pro et sobre**, inspiré des meilleures plateformes d'annonces (filtres clairs, carte + liste côte à côte, fiches denses mais aérées) avec les codes de confiance du médical (badges « vérifié », profils complets). Responsive **au même niveau** sur mobile, tablette et ordinateur : tester les trois.

Interdits (anti « look IA ») :
- dégradés décoratifs, texte en dégradé, halos et reflets lumineux
- mode sombre « néon » par défaut
- rangées de grandes icônes aux coins arrondis au-dessus de chaque titre
- emojis dans l'interface
- animations rebondissantes ou élastiques ; préférer des transitions courtes et sobres
- textes génériques ou de remplissage ; chaque phrase dit quelque chose de précis
- cartes imbriquées dans des cartes, ombres dramatiques, coins trop arrondis
Identité : terre cuite `#C2410C` (marque), vert `#0F766E` (accent), neutres zinc ; titres Bricolage Grotesque, texte Figtree. Utiliser uniquement les tokens du design system (`src/app/globals.css`), jamais de couleur en dur. Pas de mode sombre.

## SEO et GEO
- Métadonnées, sitemap et robots.txt générés via les API Next.js ; URL lisibles en français.
- Pages automatiques par ville et par rubrique (ex. « Local pour cabinet dentaire à louer à Casablanca »), **publiées seulement si elles contiennent assez d'annonces**.
- JSON-LD typé avec `schema-dts` (Organization, BreadcrumbList, annonces, FAQPage, Article), sérialisé de façon sûre.
- `llms.txt` à la racine ; **tous les robots IA autorisés** dans robots.txt.
- Guides factuels et chiffrés, FAQ : contenus servis par le CMS du backend.

## Contenus
Tous les contenus visibles (accueil et sections, blog, guides, FAQ, pages ville, textes et visuels) viennent du CMS et sont **modifiables par le client depuis l'admin**. Aucun texte marketing codé en dur hors libellés d'interface. Le HTML riche reçu du CMS est déjà nettoyé côté backend ; ne jamais l'injecter autrement que par le composant de rendu prévu.

- **Rien en dur** (décision du 18/12/2026) : aucun texte visible écrit dans le code. Composant navigateur : `const { t: tf } = useDictionary()` ; composant serveur : `const { t: tf } = await dict()` ; tableau hors composant : `msg('clé', 'texte')` puis `tm()` ; fonction hors composant : `ct('clé', 'texte', { var })` ; table de libellés : `dictRecord` / `dictLabels`. Chaque clé est déclarée dans le registre de l'API (`content.registry.*.ts`) avec le même texte par défaut. Le test `src/lib/content/__tests__/rien-en-dur.test.ts` échoue sur tout texte en dur ; une exception se justifie par `// rien-en-dur: <raison>`.

## Sécurité côté front
- Aucune donnée sensible dans les variables `NEXT_PUBLIC_*` ; variables d'environnement validées au build (échec explicite si manquante).
- Authentification par cookies httpOnly gérés par l'API ; le middleware Next ne sert qu'à la navigation, la vraie vérification est côté API.
- Formulaires : validation Zod côté client pour l'ergonomie, l'API reste la seule autorité.

## Qualité
Lint, typecheck, tests et build en CI. Lighthouse et accessibilité vérifiés sur mobile. Commits en français. Toute décision nouvelle : à consigner dans `wisal-backend/docs/00-decisions.md`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
