# AGENTS.md — wisal-front

Instructions pour toute IA ou tout développeur qui travaille sur ce dépôt (site public Wisal). À lire en entier avant d'écrire du code.

## Contexte
Wisal est une plateforme web pour les professionnels du dentaire au Maroc, dont l'objectif est de **générer des leads**. Ce dépôt est le site public. L'API est dans `bicher20/wisal-backend`, le back-office dans `bicher20/wisal-admin`.

**La documentation de référence est dans `bicher20/wisal-backend/docs/`** — lire d'abord `00-decisions.md`, puis `02-cahier-technique.md`. En cas de doute, elle fait foi.

Langue : **français** (seul indexé au lancement ; arabe plus tard, prévoir l'i18n et le RTL dès la structure).

## Phases
1. **Phase 1 : Immo, Transfer, Finance, Equip** (+ accueil, compte, profil cabinet, tableau de bord)
2. Phase 2 : Career, Academy
3. Phase 3 : Design, Build, Supply, Campus, Lab, Media
Les rubriques pas encore ouvertes s'affichent « Bientôt disponible » avec un formulaire « Prévenez-moi ». On ne démarre pas une phase tant que la précédente n'est pas terminée, testée et sans bug.

## Stack
Next.js 16 (App Router), React 19, TypeScript strict, Tailwind CSS 4, shadcn/ui (composants copiés dans le projet), Leaflet pour les cartes. Rendu serveur pour toutes les pages publiques. Images via `next/image` uniquement.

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
L'identité (logo, couleurs, typographie) sera choisie parmi 2 à 3 pistes : utiliser uniquement les tokens du design system, jamais de couleur en dur.

## SEO et GEO
- Métadonnées, sitemap et robots.txt générés via les API Next.js ; URL lisibles en français.
- Pages automatiques par ville et par rubrique (ex. « Local pour cabinet dentaire à louer à Casablanca »), **publiées seulement si elles contiennent assez d'annonces**.
- JSON-LD typé avec `schema-dts` (Organization, BreadcrumbList, annonces, FAQPage, Article), sérialisé de façon sûre.
- `llms.txt` à la racine ; **tous les robots IA autorisés** dans robots.txt.
- Guides factuels et chiffrés, FAQ : contenus servis par le CMS du backend.

## Contenus
Tous les contenus visibles (accueil et sections, blog, guides, FAQ, pages ville, textes et visuels) viennent du CMS et sont **modifiables par le client depuis l'admin**. Aucun texte marketing codé en dur hors libellés d'interface. Le HTML riche reçu du CMS est déjà nettoyé côté backend ; ne jamais l'injecter autrement que par le composant de rendu prévu.

## Sécurité côté front
- Aucune donnée sensible dans les variables `NEXT_PUBLIC_*` ; variables d'environnement validées au build (échec explicite si manquante).
- Authentification par cookies httpOnly gérés par l'API ; le middleware Next ne sert qu'à la navigation, la vraie vérification est côté API.
- Formulaires : validation Zod côté client pour l'ergonomie, l'API reste la seule autorité.

## Qualité
Lint, typecheck, tests et build en CI. Lighthouse et accessibilité vérifiés sur mobile. Commits en français. Toute décision nouvelle : à consigner dans `wisal-backend/docs/00-decisions.md`.
