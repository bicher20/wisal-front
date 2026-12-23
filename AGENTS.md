# AGENTS.md — wisal-front

Instructions pour toute IA ou tout développeur qui travaille sur ce dépôt (site public Wisal). À lire en entier avant d'écrire du code.

## Contexte
Wisal est une plateforme web pour les professionnels du dentaire au Maroc, dont l'objectif est de **générer des leads**. Ce dépôt est le site public. L'API est dans `bicher20/wisal-backend`, le back-office dans `bicher20/wisal-admin`.

**La documentation de référence est dans `bicher20/wisal-backend/docs/`** — lire d'abord `00-decisions.md`, puis `02-cahier-technique.md`. En cas de doute, elle fait foi.

**Déploiement** : dépôt séparé `bicher20/wisal-deploy` (guide de mise en ligne, compose Dokploy, versions déployées dans `versions.env`). Dokploy construit ce dépôt avec son `Dockerfile` depuis la branche d'environnement `production` (ou `recette`), placée sur le commit choisi par `wisal-deploy/scripts/versions.sh publier` : ne jamais committer sur ces deux branches.

Langue : **français uniquement** (décision du 17/12/2026 : pas d'arabe ni de darija prévus).

## Phases
1. **Phase 1 : Immo, Transfer, Finance, Equip** (+ accueil, compte, profil cabinet, tableau de bord)
2. Phase 2 : Career, Academy
3. Phase 3 : Design, Build, Supply, Campus, Lab, Media
La plateforme sera lancée publiquement avec toutes les rubriques ; le développement suit cet ordre, chaque phase terminée et testée avant la suivante.

## Stack
Next.js 16 (App Router), React 19, TypeScript strict, Tailwind CSS 4, **HeroUI v3** (piste B retenue le 17/12/2026, restylé aux couleurs Wisal), Phosphor Icons, TanStack Query, nuqs (filtres dans l'URL), cartes en Google Maps quand l'API fournit une clé, sinon MapLibre et PMTiles hébergés par Wisal (`src/lib/maps`). Liste complète : `wisal-backend/docs/08-ui-ux-bibliotheques.md`. Rendu serveur pour toutes les pages publiques. Images via `next/image` uniquement.

## Design — règles obligatoires
Refonte visuelle du 20/12/2026 (piste A « Chaleureux et humain » validée par Marouane, avec trois emprunts à la piste B : bande de chiffres clés, compteurs par rubrique, cartes « À la une » en photo pleine). Maquettes : `wisal-design/project/` (Main, Premium, Composants). Détails et justifications : `docs/decisions-front.md`.

- **Jetons uniquement** (`src/app/globals.css`) : fond blanc `--background #FFFFFF` (choix de Marouane), sections alternées et remplissages discrets en gris bleuté `--surface-alt #F6F8FB` (`bg-page`), cartes blanches à bordure fine `#EEF1F5` + ombre douce, champs `#F5F7FA` à bordure `#E3E8EF`, titres marine `#02315F`, sarcelle de marque `#06A8A2` en décor seulement, sarcelle foncé `--accent #067C77` pour les boutons et textes sarcelle (≥ 4,5:1), un ton doux par rubrique (`--tone-<rubrique>`, composant `RubricIcon`). Jamais de couleur en dur (contrôle : `/home/claude/swarm/refonte/bin/jetons.mjs`). Pas de mode sombre.
- **Formes** : champs 16 px, cartes 24 px (`rounded-[var(--radius)]`), pastilles et boutons en pilule ; ombres douces (`shadow-card`, `shadow-raised`, `shadow-float`) plutôt que des bordures.
- **Polices** : Lexend (titres) et Inter (texte), auto-hébergées par `next/font/local` ; aucun appel à Google Fonts.
- **Formulaires** : composants HeroUI restylés une fois dans `globals.css` (couche `components`) ; `Label` de `@/components/ui/field-label` ; **aucun astérisque** : `aria-required` sur les obligatoires, « (facultatif) » (prop `optional`, texte du dictionnaire) sur les autres ; choix courts et exclusifs en pastilles ; pas de `<select>` natif.
- **Images** : chaque emplacement d'image du CMS (bandeau, bandeau d'action) a un visuel par défaut (SVG originaux de `public/illustrations/`) remplaçable dans l'admin ; photos d'annonces en grand, coins arrondis, favori rond.
- **Icônes** : une seule famille, Phosphor ; pas d'emoji.
- Interdits (anti « look IA ») : dégradés décoratifs, texte en dégradé, halos ; animations rebondissantes ; textes génériques ou de remplissage ; cartes imbriquées dans des cartes, ombres dramatiques. Les pastilles d'icônes colorées au-dessus des noms de rubriques sont admises (grille des rubriques, choix de Marouane du 20/12/2026).
- Responsive au même niveau sur mobile (390 px d'abord), tablette et ordinateur.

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
